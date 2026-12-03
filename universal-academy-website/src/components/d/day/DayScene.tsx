"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Campus } from "@/components/a/campus/Model";
import { flagTexture, mistSprite } from "@/components/a/campus/textures";
import { rng } from "@/components/a/hooks";
import { CAMPUS_STOPS } from "../stops";
import type { DayClock } from "./clock";
import { LIGHT, lightAt, pulseLevels, windowLevels } from "./light";
import { BUS_Z, NB, buildFigures, busX, ballPos, evalFigure, groundY, staffX, type FigState, type P2 } from "./world";

/** Shared, mutable controls: the stage writes, the scene reads every frame (no React re-render per frame). */
export type DayCtl = { focus: string | null; dragAz: number; dragPol: number; go: boolean; phone: boolean; reduced: boolean };

const V = THREE.Vector3;
const clamp = THREE.MathUtils.clamp;
const UP = new V(0, 1, 0);

/* ---------------------------------------------------------------- camera: where to look at each time of day */
/** [t, centre x, centre z, half-width to fit (world units), elevation, azimuth]. Follows the summer day in ./timeline. */
const CAM: number[][] = [
  [390, 10, 44, 40, 0.5, 0.24],
  [425, 12, 47, 34, 0.54, 0.2],
  [452, 10, 44, 38, 0.58, 0.2],
  [472, 3, 8, 44, 0.8, 0.14],
  [492, 3, 6, 29, 1.0, 0.0],
  [514, 3, 6, 30, 0.98, 0.02],
  [540, -2, -8, 62, 0.52, 0.28],
  [610, -4, -8, 60, 0.5, 0.3],
  [630, 0, 12, 52, 0.62, 0.22],
  [660, -4, -6, 60, 0.5, 0.3],
  [700, 0, 18, 56, 0.62, 0.2],
  [728, -2, -8, 60, 0.5, 0.3],
  [765, 3, 7, 44, 0.8, 0.14],
  [810, 3, 7, 44, 0.8, 0.14],
  [838, 12, 44, 40, 0.54, 0.2],
  [880, 12, 44, 38, 0.54, 0.2],
  [1050, -4, 0, 62, 0.5, 0.34],
  [1110, -6, -8, 62, 0.46, 0.3],
];
const camOut = [0, 0, 0, 0, 0];
function camAt(t: number) {
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const a = CAM[i];
  const b = CAM[i + 1];
  const u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const w = u * u * (3 - 2 * u);
  for (let k = 0; k < 5; k++) camOut[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * w;
}

/* ---------------------------------------------------------------- sky */
const skyVert = /* glsl */ `
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const skyFrag = /* glsl */ `
uniform vec3 top; uniform vec3 hor; uniform vec3 glow; uniform vec3 sunDir;
varying vec3 vW;
void main(){
  vec3 d = normalize(vW - cameraPosition);
  float h = d.y;
  vec3 c = mix(hor, top, pow(smoothstep(-0.03, 0.2, h), 0.75));
  c = mix(c, hor * 0.92, smoothstep(0.0, -0.15, h));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  c += glow * (pow(s, 900.0) * 1.2 + pow(s, 12.0) * 0.28);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const S = {
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new V(1, 0.2, 0) } },
  fog: new THREE.Fog("#CFDCE3", 230, 1350),
  pos: new V(),
  look: new V(),
  tp: new V(),
  tl: new V(),
  tmp: new V(),
  init: false,
  go: -1,
  tm: 390,
  prevTm: 390,
  act: 0,
  et: 0,
  frames: 0,
  ready: false,
  az: 0,
  win: new Float32Array(4),
  bx: new Float32Array(6).fill(999),
  bprev: new Float32Array(6).fill(999),
  bv: new Float32Array(6),
  pul: new Float32Array(3),
};

const put3 = (a: Float32Array, o: number, x: number, y: number, z: number) => {
  a[o] = x;
  a[o + 1] = y;
  a[o + 2] = z;
};
const touch = (g: THREE.BufferGeometry) => {
  g.attributes.position.needsUpdate = true;
};
const setOpacity = (m: THREE.Material, v: number) => {
  m.opacity = v;
};
const setExposure = (gl: THREE.WebGLRenderer, v: number) => {
  gl.toneMappingExposure = v;
};
const pull = (aspect: number) => Math.max(1, Math.pow(1.6 / Math.max(aspect, 0.3), 0.8));

function Rig({ clock, ctl, pinEls, onReady }: { clock: DayClock; ctl: RefObject<DayCtl>; pinEls: RefObject<(HTMLElement | null)[]>; onReady: () => void }) {
  const { camera, size, invalidate, scene, gl } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sky = useRef<THREE.Mesh>(null);

  useEffect(() => {
    S.init = false;
    S.go = -1;
    S.frames = 0;
    S.ready = false;
    S.tm = clock.min;
    S.prevTm = clock.min;
    const off = clock.subscribe(() => invalidate());
    // the A model carries a flag that is already up; ours rises during assembly, so hide the static one
    const flag = flagTexture();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !m.userData.dayFlag && (m.material as THREE.MeshStandardMaterial)?.map === flag) m.visible = false;
      // the two parked buses baked into A's model: switch them off, ours (staff buses) take their place
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh && (im.geometry.type === "BoxGeometry" || im.geometry.type === "CylinderGeometry")) {
        const mx = new THREE.Matrix4();
        const p = new V();
        const q = new THREE.Quaternion();
        const sc = new V();
        let hit = false;
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, mx);
          mx.decompose(p, q, sc);
          if (Math.abs(p.z - 49.6) < 1.8 && p.y < 4 && (Math.abs(p.x + 17) < 6 || Math.abs(p.x - 15) < 6)) {
            mx.compose(p, q, sc.set(0, 0, 0));
            im.setMatrixAt(i, mx);
            hit = true;
          }
        }
        if (hit) im.instanceMatrix.needsUpdate = true;
      }
    });
    return off;
  }, [clock, invalidate, scene]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const c = ctl.current;
    if (!c) return;
    const cam = camera as THREE.PerspectiveCamera;
    const W = size.width;
    const H = size.height;
    const aspect = W / H;
    const wide = !c.phone && W >= 1000;
    S.et += dt;

    // display time follows the clock; big jumps glide
    const d = clock.min - S.tm;
    S.tm = Math.abs(d) > 3 && !c.reduced ? S.tm + d * (1 - Math.exp(-7 * dt)) : clock.min;
    if (Math.abs(d) < 0.002) S.tm = clock.min;
    const tm = S.tm;
    S.act += (clamp(Math.abs(tm - S.prevTm) / Math.max(dt, 1e-3) / 2, 0, 1) - S.act) * 0.25;
    S.prevTm = tm;

    // light
    lightAt(tm);
    if (sun.current) {
      sun.current.position.copy(LIGHT.sun);
      sun.current.color.copy(LIGHT.sunCol);
      sun.current.intensity = LIGHT.sunI;
    }
    S.uniforms.sunDir.value.copy(LIGHT.sun).normalize();
    if (hemi.current) {
      hemi.current.color.copy(LIGHT.sky);
      hemi.current.groundColor.copy(LIGHT.ground);
      hemi.current.intensity = LIGHT.hemiI;
    }
    S.fog.color.copy(LIGHT.fog);
    S.uniforms.top.value.copy(LIGHT.top);
    S.uniforms.hor.value.copy(LIGHT.hor);
    S.uniforms.glow.value.copy(LIGHT.glow);
    setExposure(gl, LIGHT.exposure);

    // camera
    const focus = c.focus ? CAMPUS_STOPS.find((s) => s.id === c.focus) : undefined;
    const vfov = cam.fov;
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(vfov / 2)) * aspect);
    const fit = wide ? 0.6 : 0.94;
    if (focus) {
      S.tl.set(...focus.look);
      S.tmp.set(...focus.cam).sub(S.tl).multiplyScalar(pull(aspect));
      S.tmp.applyAxisAngle(UP, clamp(c.dragAz, -0.7, 0.7));
      S.tp.copy(S.tl).add(S.tmp);
    } else {
      camAt(tm);
      const half = camOut[2] * (c.phone ? 0.74 : 1);
      const r = half / (Math.tan(hf / 2) * fit);
      const az = clamp(camOut[4] + c.dragAz + (c.reduced ? 0 : Math.sin(S.et * 0.12) * 0.05), -1.2, 1.2);
      const pol = clamp(camOut[3] + c.dragPol, 0.2, 1.25);
      S.az = az;
      S.tl.set(camOut[0], 3, camOut[1]);
      S.tp.set(Math.sin(az) * Math.cos(pol) * r, Math.sin(pol) * r, Math.cos(az) * Math.cos(pol) * r).add(S.tl);
    }
    if (c.go && S.go < 0) S.go = S.et;
    if (!S.init) {
      S.init = true;
      S.pos.copy(S.tp).add(S.tmp.set(18, 36, 70));
      S.look.copy(S.tl);
    }
    const k = c.reduced ? 60 : focus ? 2.4 : S.go < 0 ? 0 : 2.8;
    S.pos.x = THREE.MathUtils.damp(S.pos.x, S.tp.x, k, dt);
    S.pos.y = THREE.MathUtils.damp(S.pos.y, S.tp.y, k, dt);
    S.pos.z = THREE.MathUtils.damp(S.pos.z, S.tp.z, k, dt);
    S.look.x = THREE.MathUtils.damp(S.look.x, S.tl.x, k, dt);
    S.look.y = THREE.MathUtils.damp(S.look.y, S.tl.y, k, dt);
    S.look.z = THREE.MathUtils.damp(S.look.z, S.tl.z, k, dt);
    cam.position.copy(S.pos);
    cam.lookAt(S.look);
    // on wide screens the headline sits on the left: shift the picture right (and a little up, for the dock)
    if (wide) cam.setViewOffset(W, H, -W * 0.17, H * 0.04, W, H);
    else if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    if (sky.current) sky.current.position.copy(cam.position);

    // pins: project into the DOM layer
    const els = pinEls.current;
    if (els) {
      const pinA = focus ? 1 : 1 - clamp((tm - 468) / 8, 0, 1) + clamp((tm - 516) / 10, 0, 1);
      CAMPUS_STOPS.forEach((stop, i) => {
        const el = els[i];
        if (!el) return;
        S.tmp.set(stop.pin[0], stop.pin[1] + stop.h, stop.pin[2]).project(cam);
        const behind = S.tmp.z > 1;
        const x = clamp((S.tmp.x * 0.5 + 0.5) * W, 52, W - 52);
        const y = clamp((-S.tmp.y * 0.5 + 0.5) * H, 58, H - 46);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.visibility = behind ? "hidden" : "visible";
        el.style.opacity = String(pinA);
      });
    }
    S.frames++;
    if (S.frames === 3 && !S.ready) {
      S.ready = true;
      onReady();
    }
    if (c.reduced && S.frames < 12) invalidate();
    void state;
  });

  return (
    <>
      <mesh ref={sky} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[900, 32, 16]} />
        <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} uniforms={S.uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <primitive object={S.fog} attach="fog" />
      <hemisphereLight ref={hemi} intensity={1} />
      <directionalLight
        ref={sun}
        castShadow
        intensity={2.4}
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-camera-near={1}
        shadow-camera-far={500}
      />
    </>
  );
}

/* ---------------------------------------------------------------- stars and mist */
const STARS = (() => {
  const r = rng(5);
  const a = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    const th = r() * Math.PI * 2;
    const ph = Math.acos(0.05 + r() * 0.95);
    a[i * 3] = Math.sin(ph) * Math.cos(th) * 860;
    a[i * 3 + 1] = Math.cos(ph) * 860;
    a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 860;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  return g;
})();
function Stars() {
  const ref = useRef<THREE.Points>(null);
  const mat = useRef<THREE.PointsMaterial>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.position.copy(camera.position);
    if (mat.current) mat.current.opacity = clamp((LIGHT.night - 0.35) * 1.6, 0, 0.95);
  });
  return (
    <points ref={ref} geometry={STARS} frustumCulled={false} renderOrder={0}>
      <pointsMaterial ref={mat} size={2.1} sizeAttenuation={false} transparent opacity={0} depthWrite={false} fog={false} color="#EAF0FF" />
    </points>
  );
}
const MIST_GEO = (() => {
  const r = rng(99);
  const a = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    a[i * 3] = (r() - 0.5) * 320;
    a[i * 3 + 1] = 2 + r() * 30;
    a[i * 3 + 2] = (r() - 0.5) * 320;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  return g;
})();
function Mist({ still }: { still: boolean }) {
  const tex = useMemo(() => mistSprite(), []);
  const mat = useRef<THREE.PointsMaterial>(null);
  useFrame((_, dt) => {
    const arr = (MIST_GEO.attributes.position as THREE.BufferAttribute).array as Float32Array;
    if (!still) {
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.min(dt, 0.1) * (1.2 + (i % 7) * 0.25);
        if (arr[i] > 160) arr[i] = -160;
      }
      (MIST_GEO.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    const t = S.tm;
    if (mat.current) mat.current.opacity = 0.05 + 0.2 * clamp((520 - t) / 130, 0, 1) + 0.06 * clamp((t - 1000) / 80, 0, 1);
  });
  return (
    <points geometry={MIST_GEO} frustumCulled={false}>
      <pointsMaterial ref={mat} map={tex} size={24} sizeAttenuation transparent opacity={0.2} depthWrite={false} color="#ffffff" />
    </points>
  );
}

/* ---------------------------------------------------------------- figures */
const PALETTE = ["#1E8A55", "#2D4F9E", "#F2672B"];
const SKIN = ["#E6B98F", "#C98F66", "#8E5E40"];
function Figures({ n, clock, shadows }: { n: number; clock: DayClock; shadows: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const fig = useMemo(() => buildFigures(n), [n]);
  const st = useMemo<FigState>(() => ({ x: 0, z: 0, s: 0, moving: 0 }), []);
  const geo = useMemo(() => ({ body: new THREE.CapsuleGeometry(0.36, 0.7, 2, 7).translate(0, 0.71, 0), head: new THREE.IcosahedronGeometry(0.36, 1).translate(0, 1.72, 0) }), []);
  const mats = useMemo(() => ({ body: new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }), head: new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true }) }), []);
  const scale = useRef(1);
  useEffect(() => () => {
    geo.body.dispose();
    geo.head.dispose();
    mats.body.dispose();
    mats.head.dispose();
  }, [geo, mats]);
  useEffect(() => {
    const b = body.current;
    const h = head.current;
    if (!b || !h) return;
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      b.setColorAt(i, col.set(PALETTE[fig.grp[i]]));
      h.setColorAt(i, col.set(SKIN[fig.tone[i]]));
    }
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
    if (h.instanceColor) h.instanceColor.needsUpdate = true;
  }, [fig, n]);

  useFrame(({ size }) => {
    const b = body.current;
    const h = head.current;
    if (!b || !h) return;
    scale.current = size.width < 700 ? 1.75 : size.width < 1100 ? 1.35 : 1.2;
    const t = S.tm;
    const A = b.instanceMatrix.array as Float32Array;
    const B = h.instanceMatrix.array as Float32Array;
    const hopAmp = clock.reduced ? 0 : S.act;
    for (let i = 0; i < n; i++) {
      evalFigure(fig, i, t, st);
      const o = i * 16;
      const s = st.s * fig.size[i] * scale.current;
      if (s < 0.01) {
        A[o] = A[o + 5] = A[o + 10] = 0;
        B[o] = B[o + 5] = B[o + 10] = 0;
        continue;
      }
      const ph = S.et * 15 + i * 1.7;
      const hop = st.moving ? Math.abs(Math.sin(ph)) * 0.34 * hopAmp : Math.sin(S.et * 1.6 + i) * 0.03;
      const y = groundY(st.x, st.z) + hop * scale.current;
      const sq = 1 + (st.moving ? Math.sin(ph * 2) * 0.05 * hopAmp : 0);
      A[o] = s;
      A[o + 5] = s * sq;
      A[o + 10] = s;
      A[o + 12] = st.x;
      A[o + 13] = y;
      A[o + 14] = st.z;
      A[o + 15] = 1;
      B[o] = s;
      B[o + 5] = s * sq;
      B[o + 10] = s;
      B[o + 12] = st.x;
      B[o + 13] = y;
      B[o + 14] = st.z;
      B[o + 15] = 1;
    }
    b.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={body} args={[geo.body, mats.body, n]} castShadow={shadows} frustumCulled={false} />
      <instancedMesh ref={head} args={[geo.head, mats.head, n]} castShadow={shadows} frustumCulled={false} />
    </>
  );
}

/* ---------------------------------------------------------------- buses */
function busGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, c: string) => {
    g.translate(x, y, z);
    const col = new THREE.Color(c);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(a, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => add(new THREE.BoxGeometry(w, h, d), x, y, z, c);
  box(10.5, 2.9, 2.6, 0, 1.9, 0, "#F2B632");
  box(10.3, 0.15, 2.5, 0, 3.4, 0, "#F7F2E4");
  box(9, 0.9, 2.64, 0.5, 2.45, 0, "#2F3E48");
  box(10.6, 0.22, 2.64, 0, 1.35, 0, "#0E6B3F");
  box(0.12, 1.1, 2.2, -5.3, 2.4, 0, "#34464F");
  box(0.12, 0.35, 0.4, -5.3, 1.1, 0.8, "#FFF3C4");
  box(0.12, 0.35, 0.4, -5.3, 1.1, -0.8, "#FFF3C4");
  [-3.4, 3.4].forEach((wx) => [-1.25, 1.25].forEach((wz) => add(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10).rotateX(Math.PI / 2), wx, 0.55, wz, "#1D1F21")));
  return mergeGeometries(parts)!;
}
function Buses({ fig }: { fig: ReturnType<typeof buildFigures> }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => busGeometry(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame((_, dtRaw) => {
    const m = ref.current;
    if (!m) return;
    const dt = Math.max(dtRaw, 1e-3);
    const A = m.instanceMatrix.array as Float32Array;
    for (let b = 0; b < NB + 2; b++) {
      const staff = b >= NB;
      const x = staff ? staffX(b - NB, S.tm) : busX(fig.buses[b], S.tm);
      const z = staff ? 49.6 : BUS_Z;
      const o = b * 16;
      const s = x > 500 ? 0 : 1;
      // school buses face west; staff buses leave west and come back facing east
      const flip = staff && S.tm > 700 ? -1 : 1;
      A[o] = s * flip;
      A[o + 5] = s;
      A[o + 10] = s * flip;
      A[o + 12] = x;
      A[o + 13] = 0;
      A[o + 14] = z;
      A[o + 15] = 1;
      const dx = x - S.bprev[b];
      S.bv[b] += ((x > 500 || Math.abs(dx) > 12 ? 0 : Math.abs(dx) / dt) - S.bv[b]) * 0.2;
      S.bprev[b] = x;
      S.bx[b] = x;
    }
    m.instanceMatrix.needsUpdate = true;
  });
  void fig;
  return <instancedMesh ref={ref} args={[geo, mat, NB + 2]} castShadow frustumCulled={false} />;
}

/** Headlights in the dawn and dusk, and a soft dust trail behind buses that are moving. */
function BusFx({ tex }: { tex: THREE.Texture }) {
  const lights = useRef<THREE.Points>(null);
  const dust = useRef<THREE.Points>(null);
  const lm = useRef<THREE.PointsMaterial>(null);
  const lg = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NB + 2) * 2 * 3), 3));
    return g;
  }, []);
  const dg = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NB + 2) * 6 * 3), 3));
    return g;
  }, []);
  useEffect(() => () => (lg.dispose(), dg.dispose()), [lg, dg]);
  useFrame(() => {
    const L = lg.attributes.position.array as Float32Array;
    const D = dg.attributes.position.array as Float32Array;
    const t = S.tm;
    for (let b = 0; b < NB + 2; b++) {
      const x = S.bx[b];
      const z = b >= NB ? 49.6 : BUS_Z;
      const dir = b >= NB && t > 700 ? 1 : -1;
      const gone = x > 500;
      for (let k = 0; k < 2; k++) {
        const o = (b * 2 + k) * 3;
        put3(L, o, gone ? 0 : x + dir * 5.7, gone ? -90 : 1.15, z + (k ? 0.8 : -0.8));
      }
      const moving = S.bv[b] > 3 && !gone;
      for (let k = 0; k < 6; k++) {
        const o = (b * 6 + k) * 3;
        put3(D, o, x - dir * (5.8 + k * 1.9 + Math.sin(S.et * 2 + k) * 0.4), moving ? 0.5 + k * 0.32 : -90, z + Math.sin(S.et * 3 + k * 2 + b) * 0.7);
      }
    }
    touch(lg);
    touch(dg);
    if (lm.current) lm.current.opacity = clamp(LIGHT.night * 1.7 + (t < 470 ? clamp((470 - t) / 70, 0, 1) * 0.9 : 0), 0, 1);
  });
  return (
    <>
      <points ref={dust} geometry={dg} frustumCulled={false}>
        <pointsMaterial map={tex} size={5} sizeAttenuation transparent opacity={0.3} depthWrite={false} color="#D6C8A6" />
      </points>
      <points ref={lights} geometry={lg} frustumCulled={false}>
        <pointsMaterial ref={lm} map={tex} size={7} sizeAttenuation transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} color="#FFE9A8" fog={false} />
      </points>
    </>
  );
}

/** Birds and two kites drifting over the valley around midday. */
const SC = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new V(), s: new V(), e: new THREE.Euler() };
function SkyLife() {
  const birds = useRef<THREE.InstancedMesh>(null);
  const kites = useRef<THREE.InstancedMesh>(null);
  const bg = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.3, 0, 0, 0.3, -1.8, 0.5, 0, 0, 0, -0.3, 1.8, 0.5, 0, 0, 0, 0.3], 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const kg = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => {
    const k = kites.current;
    if (!k) return;
    ["#E8452B", "#F2B632", "#2F86C9"].forEach((c, i) => k.setColorAt(i, new THREE.Color(c)));
    if (k.instanceColor) k.instanceColor.needsUpdate = true;
    return () => (bg.dispose(), kg.dispose());
  }, [bg, kg]);
  useFrame(() => {
    const b = birds.current;
    const k = kites.current;
    if (!b || !k) return;
    const t = S.tm;
    const vis = clamp((t - 545) / 20, 0, 1) * clamp((940 - t) / 20, 0, 1);
    const et = S.et;
    for (let i = 0; i < 8; i++) {
      const a = et * (0.05 + (i % 3) * 0.01) + i * 0.9;
      const r = 70 + i * 8;
      const hd = a + Math.PI / 2;
      SC.p.set(Math.cos(a) * r - 10, 40 + 6 * Math.sin(i + et * 0.3), Math.sin(a) * r * 0.55 - 20);
      SC.q.setFromAxisAngle(UP, -hd);
      const f = 0.25 + Math.abs(Math.sin(et * 7 + i * 1.7)) * 1.1;
      SC.s.set(1.7 * vis, f * 1.7 * vis, 1.7 * vis);
      SC.m.compose(SC.p, SC.q, SC.s);
      b.setMatrixAt(i, SC.m);
    }
    b.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 3; i++) {
      SC.p.set(-70 + i * 52, 30 + i * 5 + Math.sin(et * 0.8 + i) * 2, -75 + Math.cos(et * 0.5 + i * 2) * 6);
      SC.e.set(-0.5, 0.5 + Math.sin(et * 0.9 + i) * 0.3, Math.PI / 4 + Math.sin(et * 1.3 + i) * 0.2);
      SC.q.setFromEuler(SC.e);
      SC.s.set(4.2 * vis, 5.4 * vis, 1);
      SC.m.compose(SC.p, SC.q, SC.s);
      k.setMatrixAt(i, SC.m);
    }
    k.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={birds} args={[bg, undefined, 8]} frustumCulled={false}>
        <meshBasicMaterial color="#26352F" side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={kites} args={[kg, undefined, 3]} frustumCulled={false}>
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}

/* ---------------------------------------------------------------- window glow, class pulse, flag, ball */
type Face = { x: number; y: number; z: number; ry: number; w: number; h: number };
function windows(pos: [number, number], size: [number, number, number], floors: number, style: "brick" | "kg"): Face[] {
  const [x, z] = pos;
  const [w, h, d] = size;
  const FLOOR = 3.4;
  const bf = Math.max(1, Math.round(w / 4));
  const bs = Math.max(1, Math.round(d / 4));
  const out: Face[] = [];
  const face = (bays: number, len: number, place: (u: number, y: number) => [number, number, number], ry: number) => {
    const bw = len / bays;
    for (let f = 0; f < floors; f++) {
      for (let b = 0; b < bays; b++) {
        const xs = style === "brick" ? [(21 / 64) * bw, (43 / 64) * bw] : [(32 / 64) * bw];
        const pw = style === "brick" ? (14 / 64) * bw : (38 / 64) * bw;
        const ph = style === "brick" ? (26 / 64) * FLOOR : (30 / 64) * h;
        const yc = style === "brick" ? h - f * FLOOR - (35 / 64) * FLOOR : h - (36 / 64) * h;
        for (const u of xs) {
          const p = place(b * bw + u - len / 2, yc);
          out.push({ x: p[0], y: p[1], z: p[2], ry, w: pw, h: ph });
        }
      }
    }
  };
  face(bf, w, (u, y) => [x + u, y, z + d / 2 + 0.05], 0);
  face(bs, d, (u, y) => [x + w / 2 + 0.05, y, z + u], Math.PI / 2);
  face(bs, d, (u, y) => [x - w / 2 - 0.05, y, z + u], -Math.PI / 2);
  return out;
}
const WIN_BLOCKS: { pos: [number, number]; size: [number, number, number]; floors: number; style: "brick" | "kg" }[] = [
  { pos: [-12, -34], size: [50, 10.2, 12], floors: 3, style: "brick" },
  { pos: [-42, -9], size: [12, 10.2, 38], floors: 3, style: "brick" },
  { pos: [30, -34], size: [20, 10.2, 12], floors: 3, style: "brick" },
  { pos: [-40, 32], size: [16, 4.6, 12], floors: 1, style: "kg" },
];
const winVert = /* glsl */ `
attribute float aR; varying float vR; varying vec2 vUv;
void main(){ vR = aR; vUv = uv; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; }`;
const winFrag = /* glsl */ `
uniform float uLevel; uniform float uMax; uniform vec3 uCol; varying float vR; varying vec2 vUv;
void main(){
  float on = smoothstep(vR * 0.7, vR * 0.7 + 0.3, uLevel);
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float g = 0.7 + 0.3 * smoothstep(0.0, 0.4, e);
  gl_FragColor = vec4(uCol * (0.92 + 0.16 * vR), on * uMax * g);
  #include <colorspace_fragment>
}`;
function Windows() {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const data = useMemo(() => {
    const r = rng(77);
    const q = new THREE.Plane();
    void q;
    const geo = new THREE.PlaneGeometry(1, 1);
    return WIN_BLOCKS.map((b) => {
      const faces = windows(b.pos, b.size, b.floors, b.style);
      const g = geo.clone();
      const aR = new Float32Array(faces.length);
      faces.forEach((_, i) => (aR[i] = r()));
      g.setAttribute("aR", new THREE.InstancedBufferAttribute(aR, 1));
      const mat = new THREE.ShaderMaterial({
        vertexShader: winVert,
        fragmentShader: winFrag,
        transparent: true,
        depthWrite: false,
        uniforms: { uLevel: { value: 0 }, uMax: { value: 0.5 }, uCol: { value: new THREE.Color("#FFD38A") } },
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      return { faces, g, mat };
    });
  }, []);
  useEffect(() => {
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    data.forEach((d, bi) => {
      const mesh = refs.current[bi];
      if (!mesh) return;
      d.faces.forEach((f, i) => {
        q.setFromAxisAngle(UP, f.ry);
        m4.compose(new V(f.x, f.y, f.z), q, new V(f.w, f.h, 1));
        mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    return () => data.forEach((d) => (d.mat.dispose(), d.g.dispose()));
  }, [data]);
  useFrame(() => {
    windowLevels(S.tm, S.win);
    const night = clamp(LIGHT.night, 0, 1);
    data.forEach((d, i) => {
      d.mat.uniforms.uLevel.value = S.win[i];
      d.mat.uniforms.uMax.value = 0.72 + 0.25 * night;
    });
  });
  return (
    <>
      {data.map((d, i) => (
        <instancedMesh key={i} ref={(el) => { refs.current[i] = el; }} args={[d.g, d.mat, d.faces.length]} frustumCulled={false} renderOrder={2} />
      ))}
    </>
  );
}

const PULSE_AT: [number, number, number][] = [[-12, 11.6, -34], [-42, 11.6, -9], [30, 11.6, -34]];
function Pulse() {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const geo = useMemo(() => new THREE.RingGeometry(0.75, 1, 40).rotateX(-Math.PI / 2), []);
  const mats = useMemo(() => PULSE_AT.map(() => new THREE.MeshBasicMaterial({ color: "#FD4C0E", transparent: true, opacity: 0, depthWrite: false, toneMapped: false })), []);
  const dot = useMemo(() => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), []);
  const bellGeo = useMemo(() => new THREE.RingGeometry(0.95, 1, 72).rotateX(-Math.PI / 2), []);
  const bell = useRef<THREE.Mesh>(null);
  const bell2 = useRef<THREE.Mesh>(null);
  const bellMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FFC83D", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), []);
  useEffect(() => () => {
    geo.dispose();
    dot.dispose();
    mats.forEach((m) => m.dispose());
    bellMat.dispose();
    bellGeo.dispose();
  }, [geo, dot, mats, bellMat, bellGeo]);
  useFrame(() => {
    pulseLevels(S.tm, S.pul);
    PULSE_AT.forEach((_, i) => {
      const m = rings.current[i];
      if (!m) return;
      const lv = S.pul[i];
      m.visible = lv > 0.01;
      const f = (S.et * 0.55 + i * 0.3) % 1;
      const s = 3 + f * 9;
      m.scale.set(s, 1, s);
      mats[i].opacity = lv * (1 - f) * 1;
    });
    // 8:30: the school bell, as two rings rolling out from the main block
    const bf = (S.tm - 508) / 12;
    const on = bf > 0 && bf < 1;
    [bell.current, bell2.current].forEach((r, k) => {
      if (!r) return;
      const f = bf - k * 0.18;
      r.visible = on && f > 0 && f < 1;
      if (r.visible) {
        const sc = 4 + f * 70;
        r.scale.set(sc, 1, sc);
      }
    });
    setOpacity(bellMat, on ? Math.sin(Math.min(1, bf) * Math.PI) * 0.8 : 0);
  });
  return (
    <>
      <mesh ref={bell} geometry={bellGeo} material={bellMat} position={[-12, 0.5, -26]} visible={false} renderOrder={3} />
      <mesh ref={bell2} geometry={bellGeo} material={bellMat} position={[-12, 0.5, -26]} visible={false} renderOrder={3} />
      {PULSE_AT.map((p, i) => (
        <group key={i} position={p}>
          <mesh ref={(el) => { rings.current[i] = el; }} geometry={geo} material={mats[i]} renderOrder={3} />
          <mesh geometry={dot} scale={[1.6, 1, 1.6]} visible={false} />
        </group>
      ))}
    </>
  );
}

function Flag() {
  const ref = useRef<THREE.Mesh>(null);
  const tex = useMemo(() => flagTexture(), []);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const t = S.tm;
    const up = clamp((t - 496) / 18, 0, 1) * (1 - clamp((t - 1078) / 20, 0, 1) * 1);
    const e = up * up * (3 - 2 * up);
    m.position.set(9.45, 3.4 + e * 8.8, -19.5);
    m.rotation.y = -0.25 + Math.sin(S.et * 2.2) * 0.12;
  });
  return (
    <mesh ref={ref} userData={{ dayFlag: true }} position={[9.45, 3.4, -19.5]}>
      <planeGeometry args={[2.7, 1.8]} />
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  );
}

function Ball() {
  const ref = useRef<THREE.Mesh>(null);
  const p = useMemo<P2>(() => [0, 0], []);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const on = S.tm > 762 && S.tm < 806;
    m.visible = on;
    if (!on) return;
    ballPos(S.tm, p);
    m.position.set(p[0], 0.65 + Math.abs(Math.sin(S.et * 6)) * 1.1, p[1]);
  });
  return (
    <mesh ref={ref} visible={false}>
      <icosahedronGeometry args={[0.6, 1]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} flatShading />
    </mesh>
  );
}

/* ---------------------------------------------------------------- the canvas */
export default function DayScene({
  clock,
  ctl,
  running,
  pinEls,
  onReady,
  tier,
  phone,
  reduced,
}: {
  clock: DayClock;
  ctl: RefObject<DayCtl>;
  running: boolean;
  pinEls: RefObject<(HTMLElement | null)[]>;
  onReady: () => void;
  tier: "high" | "low";
  phone: boolean;
  reduced: boolean;
}) {
  const low = tier === "low";
  const n = low ? 64 : 140;
  const fig = useMemo(() => buildFigures(n), [n]);
  const mist = useMemo(() => mistSprite(), []);
  return (
    <Canvas
      className="dy-canvas"
      dpr={phone ? [1, 1.5] : low ? [1, 1.5] : [1, 2]}
      shadows={low ? false : "percentage"}
      frameloop={running ? (reduced ? "demand" : "always") : "never"}
      camera={{ fov: 38, near: 1, far: 2000, position: [60, 90, 170] }}
      gl={{ antialias: !phone, powerPreference: "high-performance", preserveDrawingBuffer: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
      }}
      aria-hidden
    >
      <Rig clock={clock} ctl={ctl} pinEls={pinEls} onReady={onReady} />
      <Campus lite={low} />
      <Windows />
      <Figures n={n} clock={clock} shadows={!low} />
      <Buses fig={fig} />
      <BusFx tex={mist} />
      <SkyLife />
      <Pulse />
      <Flag />
      <Ball />
      <Stars />
      <Mist still={reduced} />
    </Canvas>
  );
}
