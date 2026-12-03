"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { events, school } from "@/content/school";
import { clamp, ease, easeOut, layoutRect, type Rect, type TiffinRuntime } from "./tiffin-runtime";

/*
 * Tiffin Time · the 3D layer. Procedurally modelled school things (steel tiffin, cricket ball, pencils,
 * geometry box, notebook, water bottle) float beside the headline, get pushed around by the pointer, then
 * drop into the six cards as the pinned sequence plays. Notes write themselves next to them, placed so they
 * never cover an object, the headline or the buttons.
 *
 * Plain three.js inside an effect; this module is loaded with next/dynamic (ssr: false) so it is its own chunk.
 */

type Props = { rt: React.RefObject<TiffinRuntime>; stage: React.RefObject<HTMLDivElement | null> };

/* ── notes, from the school's dates and timings ── */
const ev = (re: RegExp) => events.find((e) => re.test(e.title));
const dm = (re: RegExp) => {
  const e = ev(re);
  return e ? `${parseInt(e.day, 10)} ${e.month}` : "";
};
/** Summer timings run April to October, winter November to March: the note shows the ones in force today. */
const SEASON = new Date().getMonth() >= 3 && new Date().getMonth() <= 9 ? ("summer" as const) : ("winter" as const);
const hours = (school.timings?.[SEASON]?.hours ?? "").replace(/\s?[AP]M/g, "").replace(/\s*–\s*/, "–");
type NoteDef = { obj: string; text: string; side: "left" | "right"; tone: "or" | "green" | "ink"; desktop?: boolean };
/** A note only appears if its date is in the calendar data. */
const note = (date: string, n: Omit<NoteDef, "text">, text: (d: string) => string): NoteDef[] => (date ? [{ ...n, text: text(date) }] : []);
const NOTES: NoteDef[] = [
  ...note(dm(/^Republic Day/), { obj: "ball", side: "right", tone: "or" }, (d) => `Republic Day · ${d}!`),
  ...note(hours, { obj: "tiffin", side: "left", tone: "green" }, (h) => `${SEASON === "summer" ? "Summer" : "Winter"} timings: ${h}`),
  ...note(ev(/^Admissions/) ? school.admissionsOpen : "", { obj: "notebook", side: "left", tone: "ink", desktop: true }, (y) => `Admissions ${y} open`),
  ...note(dm(/^Session .* begins/), { obj: "geobox", side: "right", tone: "or", desktop: true }, (d) => `New session · ${d}`),
];

export default function TiffinScene({ rt, stage }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const notesEl = notesRef.current;
    const st = stage.current;
    if (!canvas || !notesEl || !st) return;
    const r = rt.current;
    let disposed = false;
    let teardown = () => {};

    const fam = (v: string, fb: string) => getComputedStyle(st).getPropertyValue(v).trim() || fb;
    const F = { display: fam("--font-bricolage", "system-ui"), mono: fam("--font-plex-mono", "monospace"), hand: fam("--font-caveat", "cursive") };

    (async () => {
      try {
        await Promise.all([document.fonts.load(`800 80px ${F.display}`), document.fonts.load(`500 30px ${F.mono}`), document.fonts.load(`700 30px ${F.hand}`)]);
      } catch {}
      if (disposed) return;
      teardown = build(canvas, notesEl, st, r, F);
    })().catch((err) => console.error("Tiffin 3D init failed", err));

    return () => {
      disposed = true;
      teardown();
    };
  }, [rt, stage]);

  return (
    <>
      <canvas ref={canvasRef} className="t-gl" aria-hidden />
      <div ref={notesRef} className="t-notes" aria-hidden />
    </>
  );
}

function build(canvas: HTMLCanvasElement, notesEl: HTMLDivElement, stage: HTMLElement, r: TiffinRuntime, F: { display: string; mono: string; hand: string }) {
  const textures: THREE.Texture[] = [];
  const offs: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
    el.addEventListener(type, fn, opts);
    offs.push(() => el.removeEventListener(type, fn, opts));
  };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const dprCap = () => (r.mobile ? 1.5 : 2);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap()));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.9;

  const CAMZ = 12;
  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAMZ);

  const key = new THREE.DirectionalLight(0xfff3df, 2.3);
  key.position.set(-2.2, 4.0, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(r.mobile ? 512 : 1024, r.mobile ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 });
  key.shadow.radius = 9;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.6);
  rim.position.set(7, 3, -6);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf3e9d8, 0.35));

  const wallMat = new THREE.ShadowMaterial({ color: 0x13261d, opacity: 0.2 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), wallMat);
  wall.position.z = -1.6;
  wall.receiveShadow = true;
  scene.add(wall);

  /* ── materials & textures ── */
  const phys = (color: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
  const steel = phys(0xe4e7ea, { metalness: 1, roughness: 0.17 });
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    textures.push(tx);
    return tx;
  };
  const noiseTex = canvasTex(128, 128, (g, w, h) => {
    const id = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const v = 110 + Math.random() * 90;
      id.data.set([v, v, v, 255], i * 4);
    }
    g.putImageData(id, 0, 0);
  });
  noiseTex.colorSpace = THREE.NoColorSpace;
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.repeat.set(3, 3);

  /** Centre a model, wrap it, and remember its local box (for projecting its footprint on screen). */
  const centre = (g: THREE.Group) => {
    const box = new THREE.Box3().setFromObject(g);
    const c = box.getCenter(new THREE.Vector3());
    g.children.forEach((ch) => ch.position.sub(c));
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const wrap = new THREE.Group();
    wrap.add(g);
    wrap.userData.norm = 1 / (sphere.radius * 2);
    wrap.userData.box = new THREE.Box3().setFromObject(wrap, true);
    wrap.traverse((m) => {
      if ((m as THREE.Mesh).isMesh) m.castShadow = true;
    });
    return wrap;
  };
  const V2 = (pts: number[][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

  /* ── steel tiffin (three stacked containers, lid, clamp and handle) ── */
  function tiffin() {
    const g = new THREE.Group();
    const R = 0.6;
    const Hc = 0.4;
    const prof = V2([[0, 0], [R - 0.07, 0], [R - 0.015, 0.012], [R, 0.05], [R, Hc * 0.44], [R - 0.014, Hc * 0.5], [R, Hc * 0.56], [R, Hc - 0.05], [R + 0.03, Hc - 0.036], [R + 0.036, Hc - 0.014], [R + 0.022, Hc], [R - 0.03, Hc], [0, Hc]]);
    const cg = new THREE.LatheGeometry(prof, 80);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(cg, steel);
      m.position.y = i * (Hc + 0.012);
      g.add(m);
    }
    const top = 3 * (Hc + 0.012);
    const lid = new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0.14], [0.18, 0.134], [0.38, 0.1], [0.54, 0.045], [R + 0.026, 0.012], [R + 0.032, 0], [0, 0]]), 80), steel);
    lid.position.y = top;
    g.add(lid);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), steel);
    knob.position.y = top + 0.15;
    g.add(knob);
    const stripH = top + 0.2;
    const sg = new RoundedBoxGeometry(0.12, stripH, 0.04, 2, 0.015);
    [-1, 1].forEach((s) => {
      const m = new THREE.Mesh(sg, steel);
      m.position.set(s * (R + 0.05), stripH / 2 - 0.03, 0);
      g.add(m);
    });
    const arcR = R + 0.05;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(arcR, 0.03, 14, 72, Math.PI), steel);
    arc.position.y = stripH - 0.03;
    g.add(arc);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 40), phys(0xef6136, { roughness: 0.35, clearcoat: 0.7 }));
    grip.rotation.z = Math.PI / 2;
    grip.position.y = stripH - 0.03 + arcR;
    g.add(grip);
    return centre(g);
  }

  /* ── cricket ball: polished leather, raised seam, four rows of stitching, quarter seam ── */
  function ball() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 72, 54), phys(0x9b1915, { roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.25, bumpMap: noiseTex, bumpScale: 0.6 })));
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.024, 14, 180), phys(0x7d1411, { roughness: 0.5 }));
    seam.rotation.x = Math.PI / 2;
    g.add(seam);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.5015, 0.006, 8, 160), phys(0x6a100e, { roughness: 0.6 })));
    const rows = [-0.056, -0.033, 0.033, 0.056];
    const per = 70;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.013, 0.013, 0.044), phys(0xf3ead6, { roughness: 0.75 }), rows.length * per);
    const d = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let k = 0;
    rows.forEach((y, ri) => {
      const rr = Math.sqrt(0.5 * 0.5 - y * y) + 0.004;
      const slant = (ri < 2 ? 1 : -1) * 0.55;
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2;
        d.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        const tan = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(Math.cos(slant)).addScaledVector(up, Math.sin(slant));
        d.lookAt(d.position.clone().add(tan));
        d.updateMatrix();
        inst.setMatrixAt(k++, d.matrix);
      }
    });
    g.add(inst);
    return centre(g);
  }

  /* ── hexagonal pencil ── */
  function pencil(color: number) {
    const g = new THREE.Group();
    const L = 1.5;
    const rad = 0.072;
    const flat = (geo: THREE.BufferGeometry) => {
      const n = geo.toNonIndexed();
      geo.dispose();
      n.computeVertexNormals();
      return n;
    };
    g.add(new THREE.Mesh(flat(new THREE.CylinderGeometry(rad, rad, L, 6, 1)), phys(color, { roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 })));
    const wood = new THREE.Mesh(flat(new THREE.CylinderGeometry(0.02, rad, 0.27, 6, 1)), phys(0xe9c38e, { roughness: 0.8 }));
    wood.position.y = L / 2 + 0.135;
    g.add(wood);
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.055, 16), phys(0x262626, { metalness: 0.5, roughness: 0.35 }));
    lead.position.y = L / 2 + 0.27 + 0.027;
    g.add(lead);
    const gold = phys(0xd8b45e, { metalness: 1, roughness: 0.25 });
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.07, rad * 1.07, 0.16, 36), gold);
    fer.position.y = -L / 2 - 0.08;
    g.add(fer);
    [-0.03, -0.13].forEach((y) => {
      const t = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.08, 0.007, 8, 36), gold);
      t.rotation.x = Math.PI / 2;
      t.position.y = -L / 2 + y;
      g.add(t);
    });
    const er = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.98, rad * 0.98, 0.15, 36), phys(0xf0857c, { roughness: 0.85 }));
    er.position.y = -L / 2 - 0.16 - 0.075;
    g.add(er);
    return centre(g);
  }

  /* ── geometry box: orange tin with a printed lid ── */
  function geobox() {
    const g = new THREE.Group();
    const Wd = 1.5;
    const Hh = 0.17;
    const D = 0.86;
    g.add(new THREE.Mesh(new RoundedBoxGeometry(Wd, Hh, D, 4, 0.05), phys(0xef6136, { metalness: 0.45, roughness: 0.32, clearcoat: 0.7 })));
    const lipM = new THREE.Mesh(new RoundedBoxGeometry(Wd + 0.012, 0.012, D + 0.012, 2, 0.005), phys(0xb84a26, { metalness: 0.5, roughness: 0.4 }));
    lipM.position.y = Hh * 0.18;
    g.add(lipM);
    const tex = canvasTex(1024, 560, (c, w, h) => {
      c.fillStyle = "#ef6136";
      c.fillRect(0, 0, w, h);
      // protractor
      c.save();
      c.translate(w * 0.72, h * 0.86);
      c.fillStyle = "#f2c14e";
      c.beginPath();
      c.arc(0, 0, 250, Math.PI, 0);
      c.closePath();
      c.fill();
      c.fillStyle = "#ef6136";
      c.beginPath();
      c.arc(0, 0, 120, Math.PI, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = "#13261d";
      c.lineWidth = 3;
      for (let i = 0; i <= 18; i++) {
        const a = Math.PI + (i / 18) * Math.PI;
        const l = i % 3 ? 22 : 40;
        c.beginPath();
        c.moveTo(Math.cos(a) * 250, Math.sin(a) * 250);
        c.lineTo(Math.cos(a) * (250 - l), Math.sin(a) * (250 - l));
        c.stroke();
      }
      c.restore();
      // set square
      c.strokeStyle = "#f7f7f2";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(60, 500);
      c.lineTo(60, 280);
      c.lineTo(330, 500);
      c.closePath();
      c.stroke();
      // type
      c.fillStyle = "#13261d";
      c.font = `800 120px ${F.display}`;
      c.fillText("GEOMETRY", 52, 150);
      c.fillStyle = "#f7f7f2";
      c.font = `500 26px ${F.mono}`;
      c.fillText(`${school.name} · ${school.city}`.toUpperCase(), 58, 200);
      // ruler edge
      c.fillStyle = "#f2c14e";
      c.fillRect(0, h - 26, w, 26);
      c.fillStyle = "#13261d";
      for (let x = 10; x < w; x += 16) c.fillRect(x, h - 26, 2, (x / 16) % 5 ? 10 : 18);
    });
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.08, D - 0.08), phys(0xffffff, { map: tex, metalness: 0.3, roughness: 0.35, clearcoat: 0.8 }));
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = Hh / 2 + 0.002;
    g.add(lid);
    return centre(g);
  }

  /* ── notebook in a brown-paper cover with a name label and a spiral ── */
  function notebook() {
    const g = new THREE.Group();
    const Wd = 1.0;
    const D = 1.36;
    const T = 0.11;
    const edge = canvasTex(64, 64, (c, w, h) => {
      c.fillStyle = "#fbf7ee";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#d9d2c2";
      for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
    });
    const edgeM = phys(0xffffff, { map: edge, roughness: 0.9 });
    const white = phys(0xfbf7ee, { roughness: 0.9 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(Wd - 0.04, T, D - 0.04), [edgeM, edgeM, white, white, edgeM, edgeM]));
    const kraft = phys(0xc69c64, { roughness: 0.7, bumpMap: noiseTex, bumpScale: 0.3 });
    const cg = new RoundedBoxGeometry(Wd + 0.02, 0.024, D + 0.02, 2, 0.009);
    [1, -1].forEach((s) => {
      const m = new THREE.Mesh(cg, kraft);
      m.position.y = s * (T / 2 + 0.012);
      g.add(m);
    });
    const ringG = new THREE.TorusGeometry(0.09, 0.01, 8, 28);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(ringG, steel);
      m.position.set(-Wd / 2 + 0.03, 0, -D / 2 + 0.1 + i * ((D - 0.2) / 11));
      g.add(m);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.055, T + 0.06, D + 0.03), phys(0x018349, { roughness: 0.6 }));
    band.position.x = Wd / 2 - 0.17;
    g.add(band);
    const tex = canvasTex(600, 380, (c, w) => {
      c.fillStyle = "#fbf8f0";
      c.beginPath();
      c.roundRect(0, 0, w, 380, 34);
      c.fill();
      c.strokeStyle = "#018349";
      c.lineWidth = 8;
      c.beginPath();
      c.roundRect(14, 14, w - 28, 380 - 28, 24);
      c.stroke();
      c.fillStyle = "#018349";
      // the school name, shrunk to fit inside the label's border
      let fs = 46;
      c.font = `800 ${fs}px ${F.display}`;
      while (fs > 28 && c.measureText(school.name).width > w - 80) c.font = `800 ${--fs}px ${F.display}`;
      c.textAlign = "center";
      c.fillText(school.name, w / 2, 92);
      c.textAlign = "left";
      c.fillStyle = "#13261d";
      c.font = `500 26px ${F.mono}`;
      ["NAME", "CLASS", "SUBJECT"].forEach((t, i) => {
        const y = 170 + i * 74;
        c.fillText(t, 50, y);
        c.fillRect(200, y + 4, w - 250, 3);
      });
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39), phys(0xffffff, { map: tex, roughness: 0.6, transparent: true }));
    label.rotation.x = -Math.PI / 2;
    label.position.set(0.04, T / 2 + 0.026, -0.16);
    g.add(label);
    return centre(g);
  }

  /* ── water bottle: powder-coated green, steel base, sun cap with a loop ── */
  function bottle() {
    const g = new THREE.Group();
    const prof = V2([[0, 0], [0.25, 0], [0.29, 0.02], [0.3, 0.06], [0.3, 0.98], [0.29, 1.06], [0.24, 1.14], [0.17, 1.19], [0.15, 1.22], [0.15, 1.3], [0, 1.3]]);
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 72), phys(0x0e5c3e, { roughness: 0.55, metalness: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.5 })));
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.303, 0.303, 0.14, 72, 1, true), steel);
    base.position.y = 0.1;
    g.add(base);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.304, 0.304, 0.06, 72, 1, true), phys(0xf2c14e, { roughness: 0.4 }));
    ring.position.y = 0.7;
    g.add(ring);
    const sun = phys(0xf2c14e, { roughness: 0.35, clearcoat: 0.6 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.22, 48), sun);
    cap.position.y = 1.3 + 0.11;
    g.add(cap);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 36), sun);
    loop.position.y = 1.52 + 0.08;
    g.add(loop);
    return centre(g);
  }

  /* ── cast: id, maker, float home (fractions of the half-view) & size, rest pose in the row ── */
  const E = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  type Cast = { id: string; make: () => THREE.Group; slot: string; off?: [number, number]; rest: THREE.Quaternion; D: number[]; M: number[] };
  const CAST: Cast[] = [
    { id: "ball", make: ball, slot: "ball", rest: E(0.55, 0.2, 0.4), D: [0.36, 0.66, 1.4, 0.9], M: [-0.51, -0.11, 1.2, 0.55] },
    { id: "pencilA", make: () => pencil(0xf2c14e), slot: "pencils", off: [-0.1, 0.06], rest: E(0.35, 0.2, 0.95), D: [0.86, 0.6, 0.0, 2.0], M: [0.0, -0.52, 1.0, 1.0] },
    { id: "bottle", make: bottle, slot: "bottle", rest: E(0.18, -0.5, -0.1), D: [0.46, 0.08, -1.1, 1.8], M: [-0.62, -0.53, -0.6, 0.9] },
    { id: "tiffin", make: tiffin, slot: "tiffin", rest: E(0.22, -0.55, 0.0), D: [0.7, -0.38, 0.8, 2.2], M: [0.41, -0.19, 0.7, 1.05] },
    { id: "notebook", make: notebook, slot: "notebook", rest: E(Math.PI / 2 - 0.42, 0.0, 0.16), D: [0.97, -0.02, -1.0, 1.9], M: [0.95, -0.45, -1.0, 1.0] },
    { id: "geobox", make: geobox, slot: "geobox", rest: E(Math.PI / 2 - 0.5, 0.0, -0.12), D: [0.2, -0.74, 0.4, 1.6], M: [0.49, -0.67, -0.8, 0.8] },
    { id: "pencilB", make: () => pencil(0x018349), slot: "pencils", off: [0.1, -0.04], rest: E(-0.3, -0.2, -0.75), D: [0.5, -0.88, 1.6, 1.7], M: [-0.82, -0.33, 1.0, 0.95] },
  ];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const objs = CAST.map((c, i) => {
    const g = c.make();
    scene.add(g);
    const axis = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
    return {
      ...c,
      g,
      i,
      norm: g.userData.norm as number,
      box: g.userData.box as THREE.Box3,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))),
      w: axis.clone().multiplyScalar(rnd(0.25, 0.45)),
      w0: axis.clone().multiplyScalar(rnd(0.22, 0.4)),
      ph: rnd(0, 10),
      f1: rnd(0.6, 1.1),
      f2: rnd(0.5, 1.0),
      slotPos: new THREE.Vector3(),
      slotSize: 1,
      hop: 0,
      placed: false,
      /** pops in after load */
      appear: r.rm ? 1 : 0,
      /** on-screen footprint (px, stage space): projected box, grows at once, shrinks slowly so notes don't jitter */
      rect: { l: 0, t: 0, r: 0, b: 0, init: false },
    };
  });
  type Obj = (typeof objs)[number];

  /* ── view geometry ── */
  let halfH = 1;
  let halfW = 1;
  const cards = [...stage.querySelectorAll<HTMLElement>(".t-card")];
  /** Areas notes must keep clear of: headline, lead, buttons (move with the copy), captions and the cue (fixed). */
  let copyZones: Rect[] = [];
  let fixedZones: Rect[] = [];
  let cueRect: Rect | null = null;
  const LANE_H = 54;
  let laneTop = 0;
  let laneBottom = 0;
  const measureZones = () => {
    const vis = (el: HTMLElement | null): el is HTMLElement => !!el && el.offsetWidth > 0 && getComputedStyle(el).display !== "none";
    copyZones = [".t-h", ".t-lead", ".t-ctas"].map((s) => stage.querySelector<HTMLElement>(s)).filter(vis).map((el) => layoutRect(el, stage));
    fixedZones = [...stage.querySelectorAll<HTMLElement>(".t-c, .t-cue")].filter(vis).map((el) => layoutRect(el, stage));
    const cueEl = stage.querySelector<HTMLElement>(".t-cue");
    cueRect = vis(cueEl) ? layoutRect(cueEl, stage) : null;
    // phones: a note lane right under the lede; floating objects are kept below it
    const lead = stage.querySelector<HTMLElement>(".t-lead");
    if (r.mobile && vis(lead)) {
      const lr = layoutRect(lead, stage);
      laneTop = lr.y + lr.h + 10;
      laneBottom = laneTop + LANE_H;
    } else {
      laneTop = laneBottom = 0;
    }
  };

  function resize() {
    const { W, H } = r;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap()));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    halfH = CAMZ * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    halfW = halfH * camera.aspect;
    // row slots come from the HTML cards, so the layout is CSS-driven at every size
    const slots: Record<string, { x: number; y: number; w: number; h: number }> = {};
    cards.forEach((c) => {
      const s = layoutRect(c.querySelector<HTMLElement>(".t-slot")!, stage);
      slots[c.dataset.obj!] = { x: s.x + s.w / 2, y: s.y + s.h * 0.56, w: s.w, h: s.h };
    });
    objs.forEach((o) => {
      const s = slots[o.slot];
      if (!s) return;
      const off = o.off || [0, 0];
      o.slotPos.set(((s.x + off[0] * s.w) / W) * 2 * halfW - halfW, -(((s.y - off[1] * s.h) / H) * 2 * halfH - halfH), 0);
      const sw = (s.w / W) * 2 * halfW;
      const sh = (s.h / H) * 2 * halfH;
      o.slotSize = Math.min(sw * (o.off ? 1.12 : 0.96), sh * 1.05) * (o.id === "ball" ? 0.66 : 1);
    });
    objs.forEach((o) => {
      if (o.placed) return;
      o.placed = true;
      o.pos.copy(floatTarget(o, 0));
    });
    measureZones();
    if (notesMobile !== r.mobile) buildNotes();
  }
  const vTmp = new THREE.Vector3();
  function floatTarget(o: Obj, t: number) {
    const h = r.mobile ? o.M : o.D;
    return vTmp.set(h[0] * halfW + Math.sin(t * 0.5 * o.f1 + o.ph) * 0.16, h[1] * halfH + Math.sin(t * 0.42 * o.f2 + o.ph * 1.7) * 0.2, h[2] + Math.sin(t * 0.3 + o.ph) * 0.25);
  }
  const floatSize = (o: Obj) => (r.mobile ? o.M[3] : o.D[3] * Math.min(1.15, Math.max(0.8, halfW / 5.2)));

  /* ── pointer: objects get pushed and spun ── */
  const ptr = { x: 0, y: 0, vx: 0, vy: 0, on: false, nx: 0, ny: 0 };
  const toWorld = (cx: number, cy: number) => {
    const b = stage.getBoundingClientRect();
    const nx = ((cx - b.left) / b.width) * 2 - 1;
    const ny = -(((cy - b.top) / b.height) * 2 - 1);
    return [nx, ny, nx * halfW, ny * halfH];
  };
  if (!r.rm) {
    on(stage, "pointermove", (e) => {
      const [nx, ny, x, y] = toWorld(e.clientX, e.clientY);
      if (ptr.on) {
        ptr.vx = (x - ptr.x) * 60;
        ptr.vy = (y - ptr.y) * 60;
      }
      Object.assign(ptr, { x, y, nx, ny, on: true });
    }, { passive: true });
    on(stage, "pointerleave", () => {
      ptr.on = false;
      ptr.nx = ptr.ny = 0;
    });
    on(stage, "pointerdown", (e) => {
      const [, , x, y] = toWorld(e.clientX, e.clientY);
      objs.forEach((o) => {
        const dx = o.pos.x - x;
        const dy = o.pos.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 1.6) {
          o.vel.x += (dx / d) * 5;
          o.vel.y += (dy / d) * 5 + 2;
          o.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6));
        }
      });
    });
    cards.forEach((c) => {
      const hop = () =>
        objs.forEach((o) => {
          if (o.slot === c.dataset.obj && o.hop <= 0) o.hop = 1;
        });
      on(c, "pointerenter", hop);
      on(c, "focus", hop);
    });
  }

  /* ── notes that write themselves ── */
  const NS = "http://www.w3.org/2000/svg";
  type Note = NoteDef & { el: HTMLDivElement; svg: SVGSVGElement; w: number; h: number; o: Obj; k: number; x: number; y: number; alpha: number; flip: boolean };
  let notes: Note[] = [];
  let notesMobile: boolean | null = null;
  let notesStarted = false;
  let notesStartT = 0;
  const timers: number[] = [];
  function buildNotes() {
    notesEl.replaceChildren();
    notesMobile = r.mobile;
    // reduced motion: a still frame with the things resting on the cards, no notes
    if (r.rm) {
      notes = [];
      return;
    }
    notes = NOTES.map((n) => {
      const el = document.createElement("div");
      el.className = `t-note t-note--${n.tone}`;
      const svg = document.createElementNS(NS, "svg");
      el.appendChild(svg);
      notesEl.appendChild(el);
      const probe = document.createElementNS(NS, "text");
      probe.textContent = n.text;
      svg.appendChild(probe);
      let tw = n.text.length * 12;
      let xs = [...n.text].map((_, j) => j * 12);
      try {
        tw = probe.getComputedTextLength() || tw;
        xs = [...n.text].map((_, j) => (j ? probe.getSubStringLength(0, j) : 0));
      } catch {}
      probe.remove();
      const A = 50;
      const w = tw + A + 6;
      const h = 50;
      const tx = n.side === "left" ? 0 : A;
      svg.setAttribute("width", String(w));
      svg.setAttribute("height", String(h));
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      [...n.text].forEach((ch, j) => {
        if (ch === " ") return;
        const t = document.createElementNS(NS, "text");
        t.setAttribute("x", (tx + xs[j]).toFixed(1));
        t.setAttribute("y", "26");
        t.textContent = ch;
        t.style.setProperty("--d", `${(j * 0.042).toFixed(3)}s`);
        svg.appendChild(t);
      });
      const ad = `${(n.text.length * 0.042 + 0.1).toFixed(2)}s`;
      const arrow = (d: string) => {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("class", "arrow");
        p.setAttribute("d", d);
        p.style.setProperty("--ad", ad);
        svg.appendChild(p);
      };
      if (n.side === "left") {
        arrow(`M${tw + 6} 16 C ${tw + 28} 10, ${tw + 44} 22, ${tw + 46} 40`);
        arrow(`M${tw + 37} 34 L ${tw + 46} 41 L ${tw + 52} 31`);
      } else {
        arrow(`M44 16 C 22 10, 6 22, 4 40`);
        arrow(`M13 34 L 4 41 L -2 31`);
      }
      if (notesStarted) el.classList.add("go");
      return { ...n, el, svg, w, h, o: objs.find((o) => o.id === n.obj)!, k: -1, x: 0, y: 0, alpha: 0, flip: false };
    });
  }
  function startNotes() {
    if (notesStarted || r.rm) return;
    notesStarted = true;
    notesStartT = performance.now();
    notes.forEach((n, i) => timers.push(window.setTimeout(() => n.el.classList.add("go"), 900 + i * 1100)));
  }

  /*
   * Note placement (fixes the prototype's overlaps). Each object's footprint is its model box projected to the
   * screen. A note sits beside its object (designed side first, then the other side, then above/below) at the
   * first spot that is inside the stage, clear of every object's footprint, the headline, lead, buttons,
   * captions, cue and the other notes. It keeps that spot while it stays clear; if anything moves into it the
   * note fades out at once and reappears at the next clear spot. With no clear spot, it stays hidden.
   */
  const GAP = 10;
  const DYS = [0, 28, -28, 56, -56, 90, -90, 130, -130];
  type Cand = { x: number; y: number; side: "left" | "right" | "top" | "bottom" };
  const VYS = [0, 24, 48];
  const candidate = (n: Note, k: number): Cand => {
    const R = n.o.rect;
    const per = DYS.length;
    if (k < per * 2) {
      const side = k < per ? n.side : n.side === "left" ? "right" : "left";
      const dy = DYS[k % per];
      return { side, x: side === "left" ? R.l - GAP - n.w : R.r + GAP, y: R.t + (R.b - R.t) * 0.3 - n.h * 0.8 + dy };
    }
    // above / below (no arrow): centred, then flush with either edge, stepping further away
    const j = k - per * 2;
    const top = j < 9;
    const align = Math.floor((j % 9) / 3);
    const v = VYS[j % 3];
    const ax = align === 0 ? (R.l + R.r) / 2 - n.w / 2 : align === 1 ? R.l : R.r - n.w;
    const x = Math.max(8, Math.min(r.W - n.w - 8, ax));
    return { side: top ? "top" : "bottom", x, y: top ? R.t - GAP - n.h - v : R.b + GAP + v };
  };
  const N_CANDS = DYS.length * 2 + 18;
  const hits = (a: Rect, b: Rect, pad: number) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

  const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
  function updateFootprint(o: Obj, dt: number) {
    const b = o.box;
    o.g.updateMatrixWorld(true);
    let l = Infinity;
    let t = Infinity;
    let rr = -Infinity;
    let bb = -Infinity;
    for (let i = 0; i < 8; i++) {
      const c = corners[i].set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
      c.applyMatrix4(o.g.matrixWorld).project(camera);
      const sx = (c.x + 1) * 0.5 * r.W;
      const sy = (1 - c.y) * 0.5 * r.H;
      l = Math.min(l, sx);
      rr = Math.max(rr, sx);
      t = Math.min(t, sy);
      bb = Math.max(bb, sy);
    }
    const f = o.rect;
    if (!f.init || dt === 0) {
      Object.assign(f, { l, t, r: rr, b: bb, init: true });
      return;
    }
    const k = Math.min(1, dt * 2.5);
    f.l = l < f.l ? l : f.l + (l - f.l) * k;
    f.t = t < f.t ? t : f.t + (t - f.t) * k;
    f.r = rr > f.r ? rr : f.r + (rr - f.r) * k;
    f.b = bb > f.b ? bb : f.b + (bb - f.b) * k;
  }

  let noteT = performance.now();
  /* phones: the notes take turns in the lane under the lede, each rewriting itself when its turn comes */
  const LANE_TURN = 5.5;
  let laneIdx = -1;
  let laneT0 = 0;
  const writeAgain = (n: Note) => {
    n.el.classList.remove("go");
    void n.el.offsetWidth;
    n.el.classList.add("go");
  };
  function placeLaneNotes(dt: number, now: number, fade: number) {
    const list = notes.filter((n) => !n.desktop).sort((a, b) => (a.obj === "tiffin" ? -1 : b.obj === "tiffin" ? 1 : 0));
    notes.forEach((n) => {
      if (!list.includes(n)) n.el.style.opacity = "0";
    });
    if (!list.length) return;
    const blocked: Rect[] = [...copyZones.map((z) => ({ ...z, y: z.y + r.copyDy })), ...fixedZones];
    const objRects: Rect[] = objs.map((o) => ({ x: o.rect.l, y: o.rect.t, w: o.rect.r - o.rect.l, h: o.rect.b - o.rect.t }));
    const spot = (n: Note) => {
      const R = n.o.rect;
      const w = R.r - R.l;
      const ax = n.side === "left" ? R.l + w * 0.35 - n.w : R.r - w * 0.3;
      const box = { x: Math.max(8, Math.min(r.W - n.w - 8, ax)), y: laneTop + r.copyDy, w: n.w, h: n.h };
      const ok = box.x + box.w <= r.W - 4 && !blocked.some((z) => hits(box, z, 2)) && !objRects.some((z) => hits(box, z, 2));
      return ok ? box : null;
    };
    const live = notesStarted && fade > 0.001 && laneTop > 0;
    if (live && laneIdx < 0 && now - notesStartT > 900) {
      laneIdx = 0;
      laneT0 = now;
      writeAgain(list[0]);
    }
    list.forEach((n, i) => {
      const active = live && i === laneIdx;
      const box = active ? spot(n) : null;
      const turnOver = active && (now - laneT0) / 1000 > LANE_TURN;
      if (box && !turnOver) {
        n.x = box.x;
        n.y = box.y;
        if (n.flip) {
          n.flip = false;
          n.svg.classList.remove("t-flip");
        }
        n.alpha = dt === 0 ? 1 : Math.min(1, n.alpha + dt * 4);
      } else {
        n.alpha = dt === 0 ? 0 : Math.max(0, n.alpha - dt * (turnOver ? 5 : 22));
        // once faded (turn over, or no clear spot), hand the lane to the next note
        if (active && n.alpha <= 0.001 && list.length > 1) {
          laneIdx = (laneIdx + 1) % list.length;
          laneT0 = now;
          writeAgain(list[laneIdx]);
        } else if (active && n.alpha <= 0.001 && turnOver) {
          laneT0 = now;
          writeAgain(n);
        }
      }
      n.el.style.transform = `translate3d(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px, 0)`;
      n.el.style.opacity = (n.alpha * fade).toFixed(3);
    });
  }
  function placeNotes(stepDt: number, fade: number) {
    // fades run on wall-clock time (the physics dt is clamped per frame)
    const now = performance.now();
    const dt = stepDt === 0 ? 0 : Math.min(0.25, (now - noteT) / 1000);
    noteT = now;
    if (r.mobile) {
      placeLaneNotes(dt, now, fade);
      return;
    }
    laneIdx = -1;
    const top = r.mobile ? 84 : 92;
    const blocked: Rect[] = [...copyZones.map((z) => ({ ...z, y: z.y + r.copyDy })), ...fixedZones];
    const objRects: Rect[] = objs.map((o) => ({ x: o.rect.l, y: o.rect.t, w: o.rect.r - o.rect.l, h: o.rect.b - o.rect.t }));
    const placed: Rect[] = [];
    const clear = (c: Cand, n: Note, pad: number) => {
      const box = { x: c.x, y: c.y, w: n.w, h: n.h };
      if (box.x < 8 || box.x + box.w > r.W - 8 || box.y < top || box.y + box.h > r.H - 8) return false;
      return !blocked.some((z) => hits(box, z, pad)) && !objRects.some((z) => hits(box, z, pad)) && !placed.some((z) => hits(box, z, 6));
    };
    for (const n of notes) {
      const show = notesStarted && !(n.desktop && r.mobile) && fade > 0.001;
      let ok = show && n.k >= 0 && clear(candidate(n, n.k), n, 2);
      if (show && !ok && n.alpha <= 0.02) {
        // hidden: look for the first clear spot (with a wider margin, so it doesn't flip straight back)
        n.k = -1;
        for (let k = 0; k < N_CANDS; k++) {
          if (clear(candidate(n, k), n, GAP)) {
            n.k = k;
            ok = true;
            break;
          }
        }
      }
      if (ok) {
        const c = candidate(n, n.k);
        n.x = c.x;
        n.y = c.y;
        const flip = c.side !== n.side;
        if (flip !== n.flip) {
          n.flip = flip;
          n.svg.classList.toggle("t-flip", flip);
        }
        n.alpha = dt === 0 ? 1 : Math.min(1, n.alpha + dt * 4);
        placed.push({ x: n.x, y: n.y, w: n.w, h: n.h });
      } else {
        n.alpha = dt === 0 ? 0 : Math.max(0, n.alpha - dt * 22);
        if (n.alpha > 0) placed.push({ x: n.x, y: n.y, w: n.w, h: n.h });
      }
      n.el.style.transform = `translate3d(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px, 0)`;
      n.el.style.opacity = (n.alpha * fade).toFixed(3);
    }
  }

  /*
   * Keep-out for floating objects, using the model's bounding sphere (rotation-proof): on phones the sphere stays
   * below the note lane (so never on the headline or lede); everywhere it stays above the "scroll" cue.
   */
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  function keepOut(o: Obj) {
    const hz = (CAMZ - o.pos.z) * tanHalf;
    const rad = floatSize(o) * 0.5;
    if (laneBottom > 0) {
      const yMax = (1 - (2 * (laneBottom + 6)) / r.H) * hz - rad;
      if (o.pos.y > yMax) {
        o.pos.y = yMax;
        if (o.vel.y > 0) o.vel.y = 0;
      }
    }
    if (cueRect) {
      const pxW = (2 * hz) / r.H;
      const sx = (o.pos.x / (hz * camera.aspect) + 1) * 0.5 * r.W;
      const rpx = rad / pxW;
      if (sx + rpx > cueRect.x - 10 && sx - rpx < cueRect.x + cueRect.w + 10) {
        const yMin = (1 - (2 * (cueRect.y - 10)) / r.H) * hz + rad;
        if (o.pos.y < yMin) {
          o.pos.y = yMin;
          if (o.vel.y < 0) o.vel.y = 0;
        }
      }
    }
  }

  /* ── simulation ── */
  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();
  const qY = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const axisV = new THREE.Vector3();
  const target = new THREE.Vector3();
  const ORDER = [3, 0, 2, 1, 4, 5, 6];
  let appearT = -1;
  let shown = false;
  function step(dt: number, t: number) {
    const p = r.rm ? 1 : r.progress;
    const camE = ease(clamp((p - 0.15) / 0.5));
    // camera parallax eases off as the objects settle into the row
    const tx = ptr.nx * 0.45 * (1 - camE);
    const ty = ptr.ny * 0.3 * (1 - camE);
    const ck = dt === 0 ? 1 : Math.min(1, dt * 3);
    camera.position.x += (tx - camera.position.x) * ck;
    camera.position.y += (ty - camera.position.y) * ck;
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    wall.position.z = -1.6 + 0.95 * camE;
    wallMat.opacity = 0.2 - 0.04 * camE;
    ptr.vx *= 0.9;
    ptr.vy *= 0.9;
    if (appearT < 0 && dt > 0) appearT = t;

    objs.forEach((o, i) => {
      const s = clamp((p - 0.16 - ORDER[i] * 0.035) / 0.34);
      const e = ease(s);
      const ft = floatTarget(o, r.rm ? 0 : t);
      const fx = ft.x;
      const fy = ft.y;
      const fz = ft.z;
      // fall: rise a touch, then drop onto the card
      const lift = Math.sin(Math.PI * Math.min(1, e * 1.1)) * 0.5;
      target.set(fx + (o.slotPos.x - fx) * e, fy + (o.slotPos.y - fy) * e + lift * (1 - e), fz + (o.slotPos.z - fz) * e);
      if (o.hop > 0) target.y += Math.sin(Math.PI * (1 - o.hop)) * o.slotSize * 0.35;

      if (r.rm || dt === 0) {
        o.pos.copy(target);
      } else {
        const k = 16 + 30 * e;
        const c = 2 * Math.sqrt(k) * (0.5 + 0.2 * e);
        o.vel.x += ((target.x - o.pos.x) * k - o.vel.x * c) * dt;
        o.vel.y += ((target.y - o.pos.y) * k - o.vel.y * c) * dt;
        o.vel.z += ((target.z - o.pos.z) * k - o.vel.z * c) * dt;
        if (ptr.on && e < 0.6) {
          const dx = o.pos.x - ptr.x;
          const dy = o.pos.y - ptr.y;
          const d = Math.hypot(dx, dy) || 1;
          const R = r.mobile ? 0.9 : 1.5;
          if (d < R) {
            const f = Math.pow(1 - d / R, 2);
            o.vel.x += ((dx / d) * 14 + ptr.vx * 0.6) * f * dt;
            o.vel.y += ((dy / d) * 14 + ptr.vy * 0.6) * f * dt;
            o.w.x += -ptr.vy * f * dt * 1.6;
            o.w.y += ptr.vx * f * dt * 1.6;
          }
        }
        o.pos.addScaledVector(o.vel, dt);
        o.w.lerp(o.w0, Math.min(1, dt * 0.9));
        const ang = o.w.length();
        if (ang > 1e-5) {
          qA.setFromAxisAngle(axisV.copy(o.w).divideScalar(ang), ang * dt);
          o.q.premultiply(qA).normalize();
        }
        // pop in, one after another
        const a = clamp((t - appearT - i * 0.07) / 0.9);
        o.appear = a >= 1 ? 1 : 1 + 2.4 * Math.pow(a - 1, 3) + 1.4 * Math.pow(a - 1, 2);
      }
      if (o.hop > 0) o.hop = Math.max(0, o.hop - dt * 1.3);
      const spin = o.hop > 0 ? easeOut(1 - o.hop) * Math.PI * 2 : 0;
      const idle = r.rm ? 0 : Math.sin(t * 0.8 + o.ph) * 0.14;
      qB.copy(o.rest);
      qY.setFromAxisAngle(Y, idle + spin);
      qB.premultiply(qY);
      o.g.quaternion.copy(o.q).slerp(qB, r.rm ? 1 : Math.pow(e, 0.8));
      if (e < 0.001) keepOut(o);
      o.g.position.copy(o.pos);
      const size = floatSize(o) + (o.slotSize - floatSize(o)) * e;
      o.g.scale.setScalar(Math.max(1e-4, size * o.norm * o.appear));
      updateFootprint(o, dt);
    });

    const fade = r.rm ? 0 : 1 - clamp(p / 0.08);
    notesEl.style.opacity = fade > 0 ? "1" : "0";
    if (fade > 0 || notes.some((n) => n.alpha > 0)) placeNotes(dt, fade);

    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      canvas.classList.add("on");
    }
  }

  resize();
  buildNotes();
  r.scene = { step, resize, startNotes };
  if (r.introDone) startNotes();
  r.kick();

  return () => {
    if (r.scene?.step === step) r.scene = null;
    timers.forEach((t) => window.clearTimeout(t));
    offs.forEach((f) => f());
    notesEl.replaceChildren();
    canvas.classList.remove("on");
    scene.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mat) => mat.dispose());
      if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh) (mesh as unknown as THREE.InstancedMesh).dispose();
    });
    textures.forEach((tx) => tx.dispose());
    envTex.dispose();
    roomEnv.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mat) => mat.dispose());
    });
    pmrem.dispose();
    key.shadow.dispose();
    renderer.renderLists.dispose();
    renderer.dispose();
  };
}
