"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { campusStops } from "@/content/school";
import { rng } from "../hooks";
import { Campus } from "./Model";
import { mistSprite } from "./textures";

/** progress: scroll ride 0–1. go: 0 holds the opening frame (matches the poster still); 1 starts the fly-in. */
export type Ride = { progress: number; go: number };

type V3 = [number, number, number];

/** Camera position / look-at for each stop (same order as campusStops) and where its pin stands. */
const STOPS: Record<string, { cam: V3; look: V3; pin: V3; h: number }> = {
  gate: { cam: [54, 50, 142], look: [-4, 22, -30], pin: [0, 7, 44], h: 9 },
  blocks: { cam: [16, 22, 26], look: [-16, 7, -34], pin: [-14, 11.3, -34], h: 8 },
  labs: { cam: [-2, 18, 30], look: [-42, 6, -8], pin: [-42, 11.3, -4], h: 8 },
  library: { cam: [2, 21, 10], look: [30, 6, -34], pin: [30, 11.3, -36], h: 8 },
  field: { cam: [36, 78, 92], look: [2, 0, 2], pin: [3, 0.2, 7], h: 12 },
  kg: { cam: [-4, 17, 8], look: [-38, 3, 32], pin: [-40, 5, 32], h: 8 },
  stage: { cam: [6, 15, 34], look: [42, 4, 2], pin: [44, 7.6, 2], h: 8 },
  valley: { cam: [-130, 150, 280], look: [20, 34, -200], pin: [40, 72, -330], h: 34 },
};
const LIST = campusStops.map((s) => ({ ...s, ...STOPS[s.id] }));
const N = LIST.length;
/** Opening frame: high over the valley, looking at the Mussoorie ridge. The poster still is rendered from here. */
export const INTRO_FROM = new THREE.Vector3(118, 150, 318);
const INTRO_LOOK = new THREE.Vector3(-14, 42, -150);
const INTRO_SECS = 2.9;
/** The poster still is 16:9; the camera keeps "cover" framing so any viewport matches the still exactly. */
const BASE_VFOV = 36;
const STILL_ASPECT = 16 / 9;

/* Light keys: dawn → midday → dusk */
const KEYS = [
  { sun: [170, 78, 120], sunCol: "#FFC48C", sunI: 4.2, sky: "#D9E6EE", ground: "#7F7A5E", hemiI: 1.15, fog: "#C9D8E1", top: "#5F91C2", hor: "#EFDCC8", glow: "#FFC38D" },
  { sun: [60, 170, 90], sunCol: "#FFF6E6", sunI: 4.4, sky: "#E2EEF5", ground: "#86956A", hemiI: 1.25, fog: "#CADBE6", top: "#4D84BE", hor: "#D5E6EF", glow: "#FFFFFF" },
  { sun: [-160, 52, 70], sunCol: "#FF9F6C", sunI: 3.5, sky: "#D6C3DA", ground: "#5D6683", hemiI: 1.1, fog: "#C7B9CC", top: "#3D4E82", hor: "#F2B48F", glow: "#FFA474" },
].map((k) => ({
  ...k,
  sun: new THREE.Vector3(...(k.sun as V3)),
  sunCol: new THREE.Color(k.sunCol),
  sky: new THREE.Color(k.sky),
  ground: new THREE.Color(k.ground),
  fog: new THREE.Color(k.fog),
  top: new THREE.Color(k.top),
  hor: new THREE.Color(k.hor),
  glow: new THREE.Color(k.glow),
}));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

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

/* Mutable three.js scratch objects live at module scope (one hero per page). */
const SCENE = {
  posCurve: new THREE.CatmullRomCurve3(LIST.map((s) => new THREE.Vector3(...s.cam)), false, "centripetal"),
  lookCurve: new THREE.CatmullRomCurve3(LIST.map((s) => new THREE.Vector3(...s.look)), false, "centripetal"),
  uniforms: {
    top: { value: new THREE.Color() },
    hor: { value: new THREE.Color() },
    glow: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(1, 0.2, 0) },
  },
  fog: new THREE.Fog("#CFDCE3", 230, 1350),
  tmp: { p: new THREE.Vector3(), l: new THREE.Vector3(), v: new THREE.Vector3() },
  aspect: 0,
  lineMat: new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0 }),
};

/** Keep the still's horizontal framing on viewports wider than 16:9 (like object-fit: cover). */
function fitCover(cam: THREE.PerspectiveCamera, aspect: number) {
  if (aspect === SCENE.aspect) return;
  SCENE.aspect = aspect;
  const t = Math.tan(THREE.MathUtils.degToRad(BASE_VFOV / 2));
  cam.fov = aspect > STILL_ASPECT ? THREE.MathUtils.radToDeg(2 * Math.atan(t * (STILL_ASPECT / aspect))) : BASE_VFOV;
  cam.updateProjectionMatrix();
}

function Director({ ride, pinEls }: { ride: RefObject<Ride>; pinEls: RefObject<(HTMLElement | null)[]> }) {
  const { camera, pointer, size } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sky = useRef<THREE.Mesh>(null);
  const st = useRef({ t: 0, start: -1, px: 0, py: 0, held: 0 });

  const { posCurve, lookCurve } = SCENE;

  useFrame((state, dt) => {
    const s = st.current;
    const go = ride.current?.go ?? 1;
    if (go && s.start < 0) s.start = state.clock.elapsedTime;
    const p = clamp01(ride.current?.progress ?? 0);

    // "cover" framing: wider-than-16:9 viewports crop top/bottom like the poster still does
    fitCover(camera as THREE.PerspectiveCamera, size.width / size.height);
    // dwell at each stop, glide between them
    const u = p * (N - 1);
    const i = Math.min(N - 2, Math.floor(u));
    const f = u - i;
    const target = (i + smoother(clamp01((f - 0.16) / 0.68))) / (N - 1);
    s.t = THREE.MathUtils.damp(s.t, target, 2.6, Math.min(dt, 0.1));
    posCurve.getPoint(s.t, SCENE.tmp.p);
    lookCurve.getPoint(s.t, SCENE.tmp.l);

    // opening: held on the poster frame, then a slow cinematic descent from the ridge view to the campus
    const intro = s.start < 0 ? 0 : easeInOut(clamp01((state.clock.elapsedTime - s.start) / INTRO_SECS));
    if (intro < 1) {
      SCENE.tmp.p.lerpVectors(INTRO_FROM, SCENE.tmp.p, intro);
      SCENE.tmp.l.lerpVectors(INTRO_LOOK, SCENE.tmp.l, intro);
    }

    // pointer parallax + slow idle breathing (off while held, so the first frame equals the still)
    s.px = THREE.MathUtils.damp(s.px, pointer.x, 2, dt);
    s.py = THREE.MathUtils.damp(s.py, pointer.y, 2, dt);
    const time = s.start < 0 ? 0 : state.clock.elapsedTime - s.start;
    const dist = SCENE.tmp.p.distanceTo(SCENE.tmp.l);
    const k = dist * 0.03 * intro;
    SCENE.tmp.p.x += s.px * k + Math.sin(time * 0.21) * k * 0.25;
    SCENE.tmp.p.y += s.py * k * 0.5 + Math.sin(time * 0.17) * k * 0.15;
    // QA/render hook: a fixed camera for exporting the portrait poster still
    const fixed = (window as unknown as { __aStillCam?: { pos: V3; look: V3 } }).__aStillCam;
    if (fixed) {
      SCENE.tmp.p.set(...fixed.pos);
      SCENE.tmp.l.set(...fixed.look);
    }
    camera.position.copy(SCENE.tmp.p);
    camera.lookAt(SCENE.tmp.l);

    // light: dawn → midday → dusk
    const lt = s.t * 2;
    const a = KEYS[Math.min(1, Math.floor(lt))];
    const b = KEYS[Math.min(2, Math.floor(lt) + 1)];
    const w = lt >= 2 ? 1 : lt - Math.floor(lt);
    if (sun.current) {
      sun.current.position.lerpVectors(a.sun, b.sun, w);
      sun.current.color.lerpColors(a.sunCol, b.sunCol, w);
      sun.current.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, w);
      SCENE.uniforms.sunDir.value.copy(sun.current.position).normalize();
    }
    if (hemi.current) {
      hemi.current.color.lerpColors(a.sky, b.sky, w);
      hemi.current.groundColor.lerpColors(a.ground, b.ground, w);
      hemi.current.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, w);
    }
    SCENE.fog.color.lerpColors(a.fog, b.fog, w);
    SCENE.uniforms.top.value.lerpColors(a.top, b.top, w);
    SCENE.uniforms.hor.value.lerpColors(a.hor, b.hor, w);
    SCENE.uniforms.glow.value.lerpColors(a.glow, b.glow, w);
    if (sky.current) sky.current.position.copy(camera.position);

    // project the numbered pins into the DOM layer (crisp text, no extra React roots)
    camera.updateMatrixWorld();
    const show = clamp01((p - 0.012) / 0.03) * intro;
    SCENE.lineMat.opacity = 0.75 * show;
    const els = pinEls.current;
    if (els) {
      LIST.forEach((stop, idx) => {
        const el = els[idx];
        if (!el) return;
        SCENE.tmp.v.set(stop.pin[0], stop.pin[1] + stop.h, stop.pin[2]).project(camera);
        const behind = SCENE.tmp.v.z > 1;
        const x = (SCENE.tmp.v.x * 0.5 + 0.5) * size.width;
        const y = (-SCENE.tmp.v.y * 0.5 + 0.5) * size.height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.opacity = behind ? "0" : String(show);
      });
    }
  });

  return (
    <>
      <mesh ref={sky} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[900, 32, 16]} />
        <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} uniforms={SCENE.uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <primitive object={SCENE.fog} attach="fog" />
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

function PinLines() {
  const geo = useMemo(() => {
    const pts: number[] = [];
    LIST.forEach((s) => pts.push(s.pin[0], s.pin[1], s.pin[2], s.pin[0], s.pin[1] + s.h, s.pin[2]));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return <lineSegments geometry={geo} material={SCENE.lineMat} />;
}

const MIST = (() => {
  const r = rng(99);
  const n = 260;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = (r() - 0.5) * 320;
    a[i * 3 + 1] = 2 + r() * 34;
    a[i * 3 + 2] = (r() - 0.5) * 320;
  }
  return a;
})();

const MIST_GEO = new THREE.BufferGeometry();
MIST_GEO.setAttribute("position", new THREE.BufferAttribute(MIST, 3));

function Mist({ ride }: { ride: RefObject<Ride> }) {
  const ref = useRef<THREE.Points>(null);
  const geo = MIST_GEO;
  const tex = useMemo(() => mistSprite(), []);
  useFrame((_, dt) => {
    if (!ride.current?.go) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += dt * (1.2 + (i % 7) * 0.25);
      if (arr[i] > 160) arr[i] = -160;
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial map={tex} size={22} sizeAttenuation transparent opacity={0.14} depthWrite={false} color="#ffffff" />
    </points>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    n.current++;
    if (n.current === 3) onReady();
  });
  return null;
}

export default function CampusScene({
  ride,
  running,
  onReady,
  pinEls,
  tier = "high",
}: {
  ride: RefObject<Ride>;
  running: boolean;
  onReady: () => void;
  pinEls: RefObject<(HTMLElement | null)[]>;
  /** "low": DPR 1, no real-time shadows (baked contact shadows only), half the town. */
  tier?: "high" | "low";
}) {
  const low = tier === "low";
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  return (
    <Canvas
      className="a-hero__canvas"
      dpr={low ? 1 : coarse ? [1, 1.5] : [1, 1.75]}
      shadows={low ? false : "percentage"}
      frameloop={running ? "always" : "never"}
      camera={{ fov: 36, near: 1, far: 2000, position: INTRO_FROM.toArray() }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        // dev/QA handle: draw calls and triangles of the last frame
        (window as unknown as { __aGLInfo?: () => unknown }).__aGLInfo = () => ({ ...gl.info.render, dpr: gl.getPixelRatio() });
      }}
      aria-hidden
    >
      <Director ride={ride} pinEls={pinEls} />
      <Campus lite={low} />
      <PinLines />
      <Mist ride={ride} />
      <Ready onReady={onReady} />
    </Canvas>
  );
}
