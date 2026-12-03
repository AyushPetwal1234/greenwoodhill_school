"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

export type CrestProgress = { p: number; mx: number; my: number };

/* ───────────── geometry helpers ───────────── */

function shieldShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(-1 * s, 1.02 * s);
  sh.quadraticCurveTo(-0.5 * s, 1.1 * s, 0, 1.24 * s);
  sh.quadraticCurveTo(0.5 * s, 1.1 * s, 1 * s, 1.02 * s);
  sh.lineTo(1 * s, 0.05 * s);
  sh.bezierCurveTo(1 * s, -0.62 * s, 0.5 * s, -1.0 * s, 0, -1.34 * s);
  sh.bezierCurveTo(-0.5 * s, -1.0 * s, -1 * s, -0.62 * s, -1 * s, 0.05 * s);
  sh.closePath();
  return sh;
}

/** Turn a centre-line into a filled outline of width w (mitred joins). */
function strokeShape(pts: [number, number][], w: number) {
  const L: THREE.Vector2[] = [];
  const R: THREE.Vector2[] = [];
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  for (let i = 0; i < v.length; i++) {
    const prev = v[Math.max(0, i - 1)];
    const next = v[Math.min(v.length - 1, i + 1)];
    const d1 = v[i].clone().sub(prev).normalize();
    const d2 = next.clone().sub(v[i]).normalize();
    const t = i === 0 ? d2 : i === v.length - 1 ? d1 : d1.clone().add(d2).normalize();
    const n = new THREE.Vector2(-t.y, t.x);
    const nd = i === 0 || i === v.length - 1 ? 1 : Math.max(0.35, n.dot(new THREE.Vector2(-d1.y, d1.x)));
    const off = n.multiplyScalar(w / 2 / nd);
    L.push(v[i].clone().add(off));
    R.push(v[i].clone().sub(off));
  }
  const s = new THREE.Shape();
  s.moveTo(L[0].x, L[0].y);
  L.slice(1).forEach((p) => s.lineTo(p.x, p.y));
  R.reverse().forEach((p) => s.lineTo(p.x, p.y));
  s.closePath();
  return s;
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number];
  });
}

/** The crest's letters G and H as serif stroke shapes, about 0.8 units tall (built like the old numeral). */
function monogramShapes() {
  // G: an open bowl, then the bar and spur on the right
  const g = [
    strokeShape(arc(0, 0.5, 0.44, (40 * Math.PI) / 180, (330 * Math.PI) / 180, 40), 0.14),
    strokeShape(
      [
        [0.06, 0.46],
        [0.4, 0.46],
        [0.4, 0.22],
      ],
      0.11,
    ),
  ];
  // H: two stems with serifs and a crossbar
  const h = [-0.24, 0.24].flatMap((x) => [
    strokeShape(
      [
        [x, 0.03],
        [x, 0.97],
      ],
      0.16,
    ),
    strokeShape(
      [
        [x - 0.1, 0.03],
        [x + 0.1, 0.03],
      ],
      0.07,
    ),
    strokeShape(
      [
        [x - 0.1, 0.97],
        [x + 0.1, 0.97],
      ],
      0.07,
    ),
  ]);
  h.push(
    strokeShape(
      [
        [-0.24, 0.5],
        [0.24, 0.5],
      ],
      0.09,
    ),
  );
  // condense both letters a little and set them side by side
  const place = (tx: number) => new THREE.Matrix3().makeTranslation(tx, 0).multiply(new THREE.Matrix3().makeScale(0.75, 0.85));
  const tx = (shapes: THREE.Shape[], m: THREE.Matrix3) =>
    shapes.map((s) => {
      const pts = s.getPoints(48).map((p) => p.clone().applyMatrix3(m));
      return new THREE.Shape(pts);
    });
  return [...tx(g, place(-0.37)), ...tx(h, place(0.37))];
}

function starShape(r = 0.07) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(rr * Math.cos(a), rr * Math.sin(a));
    else s.lineTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  s.closePath();
  return s;
}

function leafShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.075, 0.13, 0, 0.27);
  s.quadraticCurveTo(-0.075, 0.13, 0, 0);
  return s;
}

/* ───────────── the crest ───────────── */

function Crest({ progress }: { progress: React.RefObject<CrestProgress> }) {
  const group = useRef<THREE.Group>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const starMats = useMemo(
    () => Array.from({ length: 7 }, () => new THREE.MeshStandardMaterial({ color: "#E2C27F", metalness: 1, roughness: 0.25, emissive: "#F6D58C", emissiveIntensity: 0 })),
    [],
  );

  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#E2C27F", metalness: 1, roughness: 0.24, envMapIntensity: 1.3 }), []);
  const goldDeep = useMemo(() => new THREE.MeshStandardMaterial({ color: "#C99A4B", metalness: 1, roughness: 0.38, envMapIntensity: 1.1 }), []);
  const enamel = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#0E3A2C", metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9 }),
    [],
  );

  const geo = useMemo(() => {
    const rim = new THREE.ExtrudeGeometry(shieldShape(1), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 36 });
    rim.center();
    const field = new THREE.ExtrudeGeometry(shieldShape(0.86), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: 36 });
    field.center();
    const num = new THREE.ExtrudeGeometry(monogramShapes(), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.022, bevelSegments: 4, curveSegments: 12 });
    num.center();
    const star = new THREE.ExtrudeGeometry(starShape(), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
    star.center();
    const leaf = new THREE.ExtrudeGeometry(leafShape(), { depth: 0.015, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
    const ribbon = new THREE.ExtrudeGeometry(strokeShape(arc(0, 0.98, 1.55, (-118 * Math.PI) / 180, (-62 * Math.PI) / 180, 30), 0.17), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    return { rim, field, num, star, leaf, ribbon };
  }, []);

  // laurel: two branches of leaves curving up the sides of the shield
  const leafCount = 2 * 15;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    let k = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const t = i / 14;
        const a = -Math.PI / 2 - side * (0.18 + t * 2.0); // from the bottom up the side
        const r = 1.42 + Math.sin(t * Math.PI) * 0.06;
        p.set(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.02 - 0.05, 0.02 + Math.sin(t * Math.PI) * 0.08);
        const tangent = a + (side > 0 ? -Math.PI / 2 : Math.PI / 2); // direction of growth
        const alt = i % 2 ? 1 : -1;
        e.set(0.25 * alt, side * 0.3, tangent - Math.PI / 2 + alt * 0.62);
        q.setFromEuler(e);
        const sc = 1.05 - t * 0.45;
        s.set(sc, sc, 1);
        m.compose(p, q, s);
        leaves.current!.setMatrixAt(k++, m);
      }
    }
    leaves.current!.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const pr = progress.current ?? { p: 0, mx: 0, my: 0 };
    const time = state.clock.elapsedTime;
    const targetY = -0.45 + pr.p * Math.PI * 2 + Math.sin(time * 0.35) * 0.06 + pr.mx * 0.25;
    const targetX = 0.08 + Math.sin(time * 0.25) * 0.03 - pr.my * 0.15;
    const k = 1 - Math.pow(0.002, dt);
    g.rotation.y += (targetY - g.rotation.y) * k;
    g.rotation.x += (targetX - g.rotation.x) * k;
    g.position.y = Math.sin(time * 0.6) * 0.04;
    starMats.forEach((mat, i) => {
      const on = pr.p * 7.4 > i + 0.5 ? 1 : 0;
      mat.emissiveIntensity += (on * 0.9 - mat.emissiveIntensity) * k;
    });
  });

  const starPos = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (0.82 - (0.64 * i) / 6);
    return [Math.cos(a) * 0.52, 0.12 + Math.sin(a) * 0.62, 0.19] as [number, number, number];
  });

  return (
    <group ref={group} scale={1.05}>
      <mesh geometry={geo.rim} material={gold} />
      {[0, Math.PI].map((ry) => (
        <group key={ry} rotation-y={ry}>
          <mesh geometry={geo.field} material={enamel} position={[0, -0.02, 0.06]} />
          <mesh geometry={geo.num} material={gold} position={[0, -0.12, 0.23]} scale={0.95} />
          {starPos.map((p, i) => (
            <mesh key={i} geometry={geo.star} position={p} material={starMats[i]} />
          ))}
        </group>
      ))}
      <mesh geometry={geo.ribbon} material={goldDeep} position={[0, -1.02, 0.22]} />
      <instancedMesh ref={leaves} args={[geo.leaf, gold, leafCount]} />
    </group>
  );
}

export default function Crest3D({ progress, active, onReady }: { progress: React.RefObject<CrestProgress>; active: boolean; onReady?: () => void }) {
  return (
    <Canvas
      className="c-crest3d__canvas"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 7.4], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        onReady?.();
      }}
    >
      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} color="#fff1d6" />
      <directionalLight position={[-4, -2, 2]} intensity={0.4} color="#9fd1b8" />
      <Crest progress={progress} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} color="#fff4dc" position={[0, 3, 4]} scale={[8, 1.6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffd9a0" position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#cfe7da" position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={2.4} color="#ffffff" position={[2, 2, -4]} scale={2} />
        <Lightformer form="rect" intensity={0.6} color="#0E3A2C" position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
      </Environment>
    </Canvas>
  );
}
