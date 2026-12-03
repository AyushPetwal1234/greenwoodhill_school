import * as THREE from "three";
import { school } from "@/content/school";
import { canvas, type Fonts } from "./paper";

type Pt = [number, number];
const mats = new Map<string, THREE.MeshStandardMaterial>();
function M(color: string) {
  let m = mats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
    mats.set(color, m);
  }
  return m;
}
export function disposePopupMaterials() {
  mats.forEach((m) => m.dispose());
  mats.clear();
}

const rect = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const circ = (cx: number, cy: number, r: number, n = 28, sy = 1): Pt[] => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r * sy] as Pt);
const rrect = (x: number, y: number, w: number, h: number, r: number): Pt[] => {
  const o: Pt[] = [];
  const c = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 5; i++) o.push([cx + Math.cos(a0 + (i / 5) * (Math.PI / 2)) * r, cy + Math.sin(a0 + (i / 5) * (Math.PI / 2)) * r]);
  };
  c(x + w - r, y + r, -Math.PI / 2);
  c(x + w - r, y + h - r, 0);
  c(x + r, y + h - r, Math.PI / 2);
  c(x + r, y + r, Math.PI);
  return o;
};
/** Smooth hill: points from x0 to x1 with a sine bump, closed along the bottom. */
const hill = (x0: number, x1: number, h: number, ph = 0, n = 24): Pt[] => {
  const o: Pt[] = [[x0, 0]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    o.push([x0 + (x1 - x0) * t, h * (0.55 + 0.45 * Math.sin(Math.PI * t + ph)) * Math.sin(Math.PI * (0.08 + 0.84 * t))]);
  }
  o.push([x1, 0]);
  return o;
};

function shape(pts: Pt[], color: string, dz = 0, depth = 0.005): THREE.Mesh {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 }), M(color));
  m.position.z = dz;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function textPlane(text: string, w: number, h: number, font: string, color: string, px = 128) {
  const c = canvas(Math.round(px * (w / h)), px);
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, c.width, c.height);
  x.fillStyle = color;
  x.font = font.replace("{px}", String(Math.round(px * 0.72)));
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, c.width / 2, px * 0.54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  return m;
}

export type Layer = { hinge: THREE.Group; delay: number; lean?: number };
export type Pop = {
  group: THREE.Group;
  layers: Layer[];
  /** extra motion, called every frame while visible. o = how risen (0..1+), t = seconds */
  tick?: (o: number, t: number) => void;
  dispose: () => void;
  extra?: Record<string, unknown>;
};

class Builder {
  group = new THREE.Group();
  layers: Layer[] = [];
  disposables: { dispose: () => void }[] = [];
  /** a standing card hinged on the page at depth z; parts sit a hair apart so they read as stacked paper */
  card(z: number, parts: [Pt[], string][], delay = 0, x = 0, gusset = 0) {
    const hinge = new THREE.Group();
    hinge.position.set(x, 0, z);
    parts.forEach(([pts, col], i) => hinge.add(shape(pts, col, i * 0.0045)));
    if (gusset > 0) {
      for (const sx of [-1, 1]) {
        let minX = 99;
        let maxX = -99;
        parts[0][0].forEach(([px]) => {
          minX = Math.min(minX, px);
          maxX = Math.max(maxX, px);
        });
        const gx = sx < 0 ? minX + 0.02 : maxX - 0.02;
        const g = shape([[0, 0], [gusset, 0], [0, gusset * 0.8]], "#e9e2d0", 0, 0.004);
        g.rotation.y = -Math.PI / 2;
        g.position.set(gx, 0, 0);
        hinge.add(g);
      }
    }
    this.group.add(hinge);
    const l = { hinge, delay };
    this.layers.push(l);
    return hinge;
  }
  done(tick?: Pop["tick"], extra?: Pop["extra"]): Pop {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry) this.disposables.push(m.geometry);
    });
    return { group: this.group, layers: this.layers, tick, extra, dispose: () => this.disposables.forEach((d) => d.dispose()) };
  }
}

const win = (x: number, y: number, w: number, h: number, c = "#6a3426"): [Pt[], string] => [rect(x, y, w, h), c];

export function buildWelcome(f: Fonts): Pop {
  const b = new Builder();
  b.card(0.26, [[hill(-1.35, 0.2, 0.62, 0.3), "#a6cfa9"], [hill(-0.1, 1.35, 0.52, 1.2), "#86b995"]], 0, 0, 0.14);
  // the red-brick block, with a white band, windows and a doorway
  const blk: [Pt[], string][] = [[rect(-0.62, 0, 1.24, 0.5), "#c44a30"], [rect(-0.66, 0.5, 1.32, 0.07), "#fffaf0"], [rect(-0.16, 0, 0.32, 0.22), "#f3e7d0"], [rect(-0.1, 0, 0.2, 0.17), "#6a3426"]];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) if (!(r === 0 && c > 1 && c < 4)) blk.push(win(-0.54 + c * 0.19, 0.08 + r * 0.2 + (r === 0 ? 0.05 : 0), 0.1, 0.12, "#f6dfae"));
  b.card(0.46, blk, 0.08, 0, 0.12);
  // trees at the sides
  const tree = (x: number, s: number): [Pt[], string][] => [[rect(x - 0.025 * s, 0, 0.05 * s, 0.22 * s), "#7a4a2a"], [circ(x, 0.34 * s, 0.17 * s, 18), "#2f8a4e"], [circ(x - 0.1 * s, 0.26 * s, 0.11 * s, 14), "#3da05d"], [circ(x + 0.1 * s, 0.27 * s, 0.11 * s, 14), "#3da05d"]];
  b.card(0.58, [...tree(-1.0, 1.15), ...tree(-0.78, 0.8)], 0.2, 0, 0.1);
  b.card(0.58, [...tree(0.95, 1.0), ...tree(1.15, 0.75)], 0.22, 0, 0.1);
  b.card(0.86, [[hill(-1.3, 1.3, 0.16, 0.2, 30), "#4ba569"]], 0.3);
  // flag on the roof (flutters)
  const flagG = new THREE.Group();
  const pole = shape(rect(-0.008, 0, 0.016, 0.34), "#fffaf0");
  const fl = shape([[0.008, 0.34], [0.2, 0.33], [0.17, 0.27], [0.2, 0.21], [0.008, 0.22]], "#fd4c0e", 0.002, 0.004);
  flagG.add(pole, fl);
  flagG.position.set(0.4, 0.57, 0.46);
  b.group.add(flagG);
  const flagLayer = { hinge: flagG as unknown as THREE.Group, delay: 0.35 };
  b.layers.push(flagLayer);
  // clouds on paper arms
  const clouds: THREE.Group[] = [];
  [[0.55, 0.7, 0.0], [1.22, 0.86, 1.7]].forEach(([cx, cy, ph], i) => {
    const g = new THREE.Group();
    g.position.set(cx, 0, 0.3);
    g.add(shape(rect(-0.012, 0, 0.024, cy - 0.15), "#e9e2d0"));
    const cl = new THREE.Group();
    cl.position.y = cy;
    cl.add(shape([...circ(-0.12, 0, 0.1, 14), ...circ(0, 0.05, 0.14, 16), ...circ(0.13, -0.01, 0.1, 14)].slice(0, 0), "#fff"));
    for (const [ox, oy, r] of [[-0.14, 0, 0.1], [0, 0.05, 0.14], [0.14, 0, 0.1], [0, -0.02, 0.12]] as const) cl.add(shape(circ(ox, oy, r, 16), "#e4f1f8", 0.004 * i));
    g.add(cl);
    b.group.add(g);
    clouds.push(cl);
    b.layers.push({ hinge: g, delay: 0.15 + i * 0.1 });
    void ph;
  });
  void f;
  return b.done((o, t) => {
    flagG.rotation.y = Math.sin(t * 3.1) * 0.35;
    fl.scale.x = 0.9 + Math.sin(t * 4.2) * 0.1;
    fl.rotation.z = Math.sin(t * 2.7) * 0.06;
    clouds.forEach((c, i) => (c.position.x = Math.sin(t * 0.6 + i * 2) * 0.06));
    void o;
  });
}

export function buildAdmissions(f: Fonts): Pop {
  const b = new Builder();
  const pillar = (x: number): [Pt[], string][] => [[rect(x - 0.1, 0, 0.2, 0.44), "#c44a30"], [rect(x - 0.13, 0.44, 0.26, 0.07), "#fffaf0"], [circ(x, 0.58, 0.07, 14), "#fd4c0e"]];
  b.card(0.3, [...pillar(-1.0), ...pillar(1.0), [rect(-1.1, 0.38, 2.2, 0.08), "#007046"], [rect(-0.5, 0.46, 1.0, 0.1), "#007046"], [rect(-0.45, 0.48, 0.9, 0.06), "#fffaf0"]], 0, 0, 0.14);
  // two gate doors that swing open
  const doors: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(sx * 0.88, 0, 0.34);
    const bars: [Pt[], string][] = [[rect(sx < 0 ? 0 : -0.8, 0, 0.8, 0.34), "#fd4c0e"]];
    for (let i = 0; i < 6; i++) bars.push([rect((sx < 0 ? 0.06 : -0.74) + i * 0.13, 0.05, 0.05, 0.24), "#fff2e8"]);
    bars.forEach(([p, c], i) => g.add(shape(p, c, i * 0.004)));
    b.group.add(g);
    doors.push(g);
    b.layers.push({ hinge: g, delay: 0.05 });
  }
  // five steps, 1 to 5
  const nums: THREE.Mesh[] = [];
  const cols = ["#007046", "#2b6848", "#e3a21a", "#fd4c0e", "#d63b06"];
  for (let i = 0; i < 5; i++) {
    const h = 0.16 + i * 0.1;
    const hg = b.card(0.62, [[rect(-0.19, 0, 0.38, h), cols[i]], [rect(-0.19, h - 0.04, 0.38, 0.04), "#fffaf0"]], 0.25 + i * 0.1, -0.84 + i * 0.42, 0.08);
    const n = textPlane(String(i + 1), 0.2, 0.2, `700 {px}px ${f.display}`, "#fffaf0");
    n.position.set(0, h * 0.45, 0.014);
    hg.add(n);
    nums.push(n);
  }
  return b.done((o) => {
    doors.forEach((d, i) => (d.rotation.y = (i ? -1 : 1) * Math.min(1.1, Math.max(0, o - 0.15)) * 0.8));
  });
}

export function buildClassrooms(f: Fonts): Pop {
  const b = new Builder();
  const chalk: [Pt[], string][] = [[rect(-1.1, 0.0, 1.5, 0.5), "#2f4a3a"], [rect(-1.14, -0.03, 1.58, 0.05), "#b98a52"]];
  [[-1.0, 0.38, 0.5], [-1.0, 0.28, 0.32], [-0.35, 0.34, 0.5]].forEach(([x, y, w]) => chalk.push([rect(x, y, w, 0.012), "#f1efe6"]));
  chalk.push([circ(-0.55, 0.15, 0.07, 14), "#fd4c0e"]);
  b.card(0.26, chalk, 0, 0, 0.12);
  const DK = 0.3;
  b.card(0.6, [[rect(-0.95, DK, 1.9, 0.06), "#c98a4b"], [rect(-0.88, 0, 0.06, DK), "#8a5a2e"], [rect(0.82, 0, 0.06, DK), "#8a5a2e"], [rect(-0.95, DK + 0.06, 1.9, 0.015), "#e0b078"]], 0, 0, 0.12);
  // things on the desk, drawn from y = 0 and scaled up
  const on = (parts: [Pt[], string][], x: number, k: number, delay: number) => {
    const h = b.card(0.62, parts, delay, x, 0.05);
    h.position.y = DK + 0.075;
    h.scale.setScalar(k);
  };
  on([[rect(-0.14, 0, 0.28, 0.04), "#3a3a3a"], [rect(-0.04, 0.04, 0.06, 0.3), "#4a4a4a"], [rect(-0.1, 0.3, 0.18, 0.05), "#fd4c0e"], [rect(0.04, 0.16, 0.05, 0.22), "#3a3a3a"], [circ(0.065, 0.4, 0.05, 12), "#fd4c0e"]], -0.55, 1.5, 0.15);
  on([[[[-0.1, 0], [0.12, 0], [0.05, 0.17], [0.05, 0.27], [-0.03, 0.27], [-0.03, 0.17]], "#cfe8f2"], [[[-0.08, 0.01], [0.1, 0.01], [0.065, 0.1], [-0.045, 0.1]], "#2fb56f"], [rect(-0.03, 0.27, 0.08, 0.02), "#fffaf0"]], -0.05, 1.5, 0.25);
  on([[rect(-0.17, 0, 0.34, 0.07), "#007046"], [rect(-0.14, 0.07, 0.3, 0.06), "#fd4c0e"], [rect(-0.18, 0.13, 0.32, 0.07), "#e3a21a"], [rect(-0.12, 0.2, 0.26, 0.055), "#2f6fb0"], [rect(-0.17, 0.01, 0.3, 0.012), "#fffaf0"]], 0.5, 1.5, 0.35);
  on([[rect(-0.03, 0, 0.06, 0.28), "#cfe8f2"], [rect(-0.026, 0.01, 0.052, 0.12), "#fd4c0e"]], 0.85, 1.5, 0.4);
  b.card(0.86, [[hill(-1.3, 1.3, 0.1, 0.4, 30), "#cfd8cf"]], 0.4);
  void f;
  return b.done();
}

export function buildSports(f: Fonts): Pop {
  const b = new Builder();
  // goalposts with a net
  const goal: [Pt[], string][] = [[rect(-1.08, 0, 0.05, 0.6), "#fffaf0"], [rect(-0.45, 0, 0.05, 0.6), "#fffaf0"], [rect(-1.08, 0.58, 0.68, 0.05), "#fffaf0"]];
  for (let i = 0; i < 12; i++) goal.push([rect(-1.03 + i * 0.05, 0.02, 0.008, 0.56), "#d7dcd4"]);
  for (let j = 0; j < 8; j++) goal.push([rect(-1.03, 0.04 + j * 0.07, 0.58, 0.008), "#d7dcd4"]);
  b.card(0.3, goal, 0, 0, 0.14);
  // curved running track
  const track: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    track.push([-1.3 + 2.6 * t, 0.12 + 0.22 * Math.sin(Math.PI * t)]);
  }
  for (let i = 24; i >= 0; i--) {
    const t = i / 24;
    track.push([-1.3 + 2.6 * t, 0.02 + 0.22 * Math.sin(Math.PI * t)]);
  }
  b.card(0.56, [[track, "#e8643a"]], 0.1, 0, 0.08);
  // trophy
  const cup: Pt[] = [[-0.11, 0.62], [0.11, 0.62], [0.09, 0.5], [0.03, 0.42], [0.03, 0.34], [-0.03, 0.34], [-0.03, 0.42], [-0.09, 0.5]];
  b.card(0.7, [[rect(-0.1, 0, 0.2, 0.07), "#3a3a3a"], [rect(-0.07, 0.07, 0.14, 0.08), "#e3a21a"], [rect(-0.04, 0.15, 0.08, 0.2), "#e3a21a"], [cup.map(([x, y]) => [x, y - 0.0] as Pt), "#f2c14e"], [circ(-0.14, 0.54, 0.05, 10), "#e3a21a"], [circ(0.14, 0.54, 0.05, 10), "#e3a21a"], [circ(0, 0.52, 0.03, 10), "#fffaf0"]].map(([p, c]) => [(p as Pt[]).map(([x, y]) => [x + 0.78, y] as Pt), c as string] as [Pt[], string]), 0.3, 0, 0.06);
  // a paper football on a wire, swinging
  const arm = b.card(0.45, [[rect(-0.02, 0, 0.03, 0.98), "#9a9484"], [rect(-0.02, 0.95, 0.54, 0.03), "#9a9484"]], 0.2, 0.05, 0.08);
  const pend = new THREE.Group();
  pend.position.set(0.47, 0.95, 0.004);
  pend.add(shape(rect(-0.004, -0.34, 0.008, 0.34), "#3a3a3a"));
  const ball = new THREE.Group();
  ball.position.y = -0.34;
  ball.add(shape(circ(0, -0.13, 0.13, 24), "#fffaf0"));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ball.add(shape(circ(Math.cos(a) * 0.08, -0.13 + Math.sin(a) * 0.08, 0.035, 5), "#3a3a3a", 0.005));
  }
  ball.add(shape(circ(0, -0.13, 0.04, 5), "#3a3a3a", 0.005));
  pend.add(ball);
  arm.add(pend);
  b.card(0.88, [[hill(-1.3, 1.3, 0.12, 0.2, 30), "#8fc26b"]], 0.4);
  void f;
  return b.done((o, t) => {
    pend.rotation.z = Math.sin(t * 2.1) * 0.32 * Math.min(1, o);
  });
}

export function buildBus(f: Fonts): Pop {
  const b = new Builder();
  const homes: [Pt[], string][] = [];
  [[-1.15, 0.36, "#f2b8a0"], [-0.8, 0.5, "#cfe0f2"], [-0.4, 0.3, "#f6e3a1"], [0.45, 0.46, "#d8e8c8"], [0.85, 0.33, "#f2b8a0"], [1.2, 0.52, "#cfe0f2"]].forEach(([x, h, c], i) => {
    homes.push([rect((x as number) - 0.15, 0, 0.3, h as number), c as string]);
    homes.push([[[(x as number) - 0.17, h as number], [(x as number) + 0.17, h as number], [x as number, (h as number) + 0.14]], "#c44a30"]);
    homes.push(win((x as number) - 0.07, (h as number) * 0.45, 0.06, 0.07, "#6a3426"));
    void i;
  });
  b.card(0.3, homes, 0, 0, 0.1);
  b.card(0.44, [[circ(-0.2, 0.2, 0.17, 18), "#2f8a4e"], [rect(-0.215, 0, 0.03, 0.12), "#7a4a2a"], [circ(0.2, 0.17, 0.14, 18), "#3da05d"], [rect(0.185, 0, 0.03, 0.1), "#7a4a2a"]].map(([p, c]) => [(p as Pt[]).map(([x, y]) => [x + 0.02, y] as Pt), c as string] as [Pt[], string]), 0.1, 0, 0.08);
  // the road, printed flat on the page, with a slot line
  const road = new THREE.Group();
  const rd = shape(rect(-1.4, 0, 2.8, 0.3), "#4a4f52", 0, 0.004);
  rd.rotation.x = -Math.PI / 2;
  rd.position.set(0, 0.002, 0.82);
  road.add(rd);
  for (let i = 0; i < 12; i++) {
    const d = shape(rect(-1.3 + i * 0.23, 0, 0.12, 0.012), "#fffaf0", 0, 0.002);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.0075, 0.67);
    road.add(d);
  }
  b.group.add(road);
  // bus (a card that slides along x), on a pull-tab
  const busG = new THREE.Group();
  const bus: [Pt[], string][] = [[rrect(-0.34, 0.06, 0.68, 0.3, 0.05), "#f6c314"], [rect(-0.34, 0.14, 0.68, 0.035), "#fd4c0e"], [rect(-0.34, 0.2, 0.68, 0.01), "#d9a400"]];
  for (let i = 0; i < 5; i++) bus.push([rrect(-0.3 + i * 0.12, 0.23, 0.09, 0.09, 0.015), "#bfe3f2"]);
  bus.push([rrect(0.22, 0.23, 0.1, 0.11, 0.015), "#bfe3f2"]);
  bus.forEach(([p, c], i) => busG.add(shape(p, c, i * 0.004)));
  for (const wx of [-0.2, 0.2]) {
    busG.add(shape(circ(wx, 0.06, 0.07, 18), "#2a2a2a", 0.03));
    busG.add(shape(circ(wx, 0.06, 0.03, 12), "#d7dcd4", 0.036));
  }
  const busHinge = new THREE.Group();
  busHinge.position.set(0, 0.012, 0.66);
  busHinge.add(busG);
  b.group.add(busHinge);
  b.layers.push({ hinge: busHinge, delay: 0.25 });
  // pull tab: a standing paper tab in front of the road, with a finger loop; it carries the bus
  const tab = new THREE.Group();
  const tcard = [shape(rrect(-0.2, 0, 0.4, 0.15, 0.045), "#fd4c0e", 0, 0.006), shape(circ(0.13, 0.075, 0.025, 14), "#fffaf0", 0.0065, 0.002)];
  tcard.forEach((m) => tab.add(m));
  const lbl = textPlane("PULL", 0.24, 0.09, `800 {px}px ${f.ui}`, "#fffaf0", 64);
  lbl.position.set(-0.05, 0.075, 0.0125);
  tab.add(lbl);
  tab.rotation.x = -0.35;
  const tabWrap = new THREE.Group();
  tabWrap.position.set(0, 0.005, 0.9);
  tabWrap.add(tab);
  b.group.add(tabWrap);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 0.1, 0.1);
  hit.rotation.x = -0.6;
  tabWrap.add(hit);
  const state = { x: -0.7, target: -0.7, hit, tab: tabWrap };
  return b.done((o) => {
    state.x += (state.target - state.x) * 0.18;
    busHinge.position.x = state.x;
    tabWrap.position.x = state.x;
    tabWrap.scale.setScalar(Math.min(1, o * 1.5) * 1.25);
  }, { pull: state });
}

export function buildWeek(f: Fonts, photos: THREE.Texture[]): Pop {
  const b = new Builder();
  const pola = (x: number, z: number, rot: number, delay: number, tex: THREE.Texture | undefined, col: string) => {
    const hinge = b.card(z, [[rect(-0.27, 0.0, 0.54, 0.62), "#fffdf7"], [rect(-0.22, 0.14, 0.44, 0.42), "#cfd8cf"]], delay, x, 0.08);
    hinge.children[0].parent!.rotation.z = 0;
    const holder = new THREE.Group();
    holder.rotation.z = rot;
    hinge.children.slice().forEach((c) => {
      hinge.remove(c);
      holder.add(c);
    });
    hinge.add(holder);
    if (tex) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
      p.position.set(0, 0.35, 0.011);
      p.castShadow = false;
      holder.add(p);
    }
    for (const [cx, cy, sx, sy] of [[-0.27, 0.62, 1, -1], [0.27, 0.62, -1, -1]] as const) holder.add(shape([[cx, cy], [cx + sx * 0.1, cy], [cx, cy + sy * 0.1]], col, 0.0095, 0.003));
    return hinge;
  };
  pola(-0.95, 0.5, 0.1, 0, photos[0], "#fd4c0e");
  pola(-0.3, 0.62, -0.06, 0.12, photos[1], "#007046");
  pola(0.38, 0.52, 0.08, 0.06, photos[2], "#e3a21a");
  // rosette: the school's years since April 2013 (no results claims: Greenwood has not published any)
  const sc: Pt[] = [];
  const n = 18;
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2;
    const r = 0.26 + (i % 4 < 2 ? 0.04 : 0);
    sc.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const ros = b.card(0.74, [[[[-0.16, 0.3], [-0.02, 0.3], [-0.12, -0.02], [-0.22, -0.02]], "#007046"], [[[0.02, 0.3], [0.16, 0.3], [0.22, -0.02], [0.12, -0.02]], "#fd4c0e"]].map(([p, c]) => [p as Pt[], c as string] as [Pt[], string]), 0.35, 0.95, 0.06);
  const disc = shape(sc, "#fd4c0e", 0.008, 0.006);
  disc.position.y = 0.52;
  const disc2 = shape(circ(0, 0, 0.2, 28), "#fffaf0", 0.016, 0.004);
  disc2.position.y = 0.52;
  const yrs = textPlane(String(school.yearsOfExcellence), 0.24, 0.15, `700 {px}px ${f.display}`, "#007046");
  yrs.position.set(0, 0.565, 0.024);
  const yrsW = textPlane("YEARS", 0.22, 0.055, `800 {px}px ${f.ui}`, "#fd4c0e", 64);
  yrsW.position.set(0, 0.445, 0.024);
  ros.add(disc, disc2, yrs, yrsW);
  return b.done((o, t) => {
    ros.rotation.z = Math.sin(t * 1.4) * 0.03 * o;
  });
}
