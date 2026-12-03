/**
 * "The Seal": a real-time still life lit like a product shot. An ivory admissions letter on green
 * baize, a brass stamp presses a wax seal into it, then the letter's gold foil prints itself on.
 * Pointer moves the key light and the stamp; a click / tap on the desk sets another seal.
 * Everything is procedural (no images). Plain three.js; React only mounts and disposes it.
 */
import * as THREE from "three";

export type SealCopyStep = { el: HTMLElement; t: number; d: number; kind: "rise" | "mask" | "fade" };

export type SealOptions = {
  /** Element the canvas fills (the hero stage). */
  host: HTMLElement;
  /** Copy block (layout + pointer exclusion). */
  copy: HTMLElement;
  /** Bottom bar on landscape layouts (the letter stays above it). */
  foot: HTMLElement | null;
  /** Fixed site header height. */
  headerH: () => number;
  reduced: boolean;
  /** Copy intro, driven by the scene clock so it stays in sync with the stamp. */
  steps: SealCopyStep[];
  /** Italic line whose gold sweep runs once it has risen. */
  sweepEl: HTMLElement | null;
  /** Letter text: admissions session, founding date, school name, city, and the founding year in roman numerals (seal ring). */
  text: { year: string; founded: string; name: string; place: string; roman: string };
  /** Fonts (CSS font-family lists from next/font variables). */
  fonts: { display: string; label: string };
  onReady: () => void;
  onStamp: () => void;
  onCopyDone: () => void;
  onFail: () => void;
  /** Aborted when React unmounts while the scene is still being built. */
  signal: AbortSignal;
};

export type SealHandle = { go: () => void; skipCopy: () => void; dispose: () => void };

/* ───────────────────────── helpers ───────────────────────── */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
function rng(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
function mkCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
const ctx2d = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
const yieldFrame = () => new Promise<void>((r) => setTimeout(r, 0));

/** Soft multi-octave value noise painted into ctx (bilinear-upscaled random grids). */
function paintNoise(ctx: CanvasRenderingContext2D, w: number, h: number, rand: Rand, { octaves = 5, base = 6, alpha = 0.5, tint = [255, 255, 255] } = {}) {
  for (let o = 0; o < octaves; o++) {
    const gw = Math.max(2, Math.round(base * Math.pow(2, o) * (w / Math.max(w, h))));
    const gh = Math.max(2, Math.round(base * Math.pow(2, o) * (h / Math.max(w, h))));
    const g = mkCanvas(gw, gh);
    const gx = ctx2d(g);
    const id = gx.createImageData(gw, gh);
    for (let i = 0; i < gw * gh; i++) {
      const v = rand();
      id.data[i * 4] = tint[0] * v;
      id.data[i * 4 + 1] = tint[1] * v;
      id.data[i * 4 + 2] = tint[2] * v;
      id.data[i * 4 + 3] = 255;
    }
    gx.putImageData(id, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = alpha / (o + 1);
    ctx.drawImage(g, 0, 0, w, h);
    ctx.restore();
  }
}

/** Height canvas (grey) → tangent-space normal map canvas. */
function heightToNormal(src: HTMLCanvasElement, strength: number, wrap = false) {
  const w = src.width,
    h = src.height;
  const d = ctx2d(src).getImageData(0, 0, w, h).data;
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = d[i * 4] / 255;
  const out = mkCanvas(w, h);
  const ox = ctx2d(out);
  const id = ox.createImageData(w, h);
  const o = id.data;
  const at = (x: number, y: number) => {
    if (wrap) {
      x = (x + w) % w;
      y = (y + h) % h;
    } else {
      x = x < 0 ? 0 : x >= w ? w - 1 : x;
      y = y < 0 ? 0 : y >= h ? h - 1 : y;
    }
    return H[y * w + x];
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength; // canvas rows run down, v runs up
      const l = Math.hypot(dx, dy, 1);
      const k = (y * w + x) * 4;
      o[k] = ((-dx / l) * 0.5 + 0.5) * 255;
      o[k + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      o[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      o[k + 3] = 255;
    }
  ox.putImageData(id, 0, 0);
  return out;
}

/** Shield outline as a canvas path. (cx,cy) centre, s = scale px/unit. */
function shieldPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const P = (x: number, y: number): [number, number] => [cx + x * s, cy - y * s];
  ctx.beginPath();
  ctx.moveTo(...P(-1, 1.02));
  ctx.quadraticCurveTo(...P(-0.5, 1.1), ...P(0, 1.24));
  ctx.quadraticCurveTo(...P(0.5, 1.1), ...P(1, 1.02));
  ctx.lineTo(...P(1, 0.05));
  ctx.bezierCurveTo(...P(1, -0.62), ...P(0.5, -1.0), ...P(0, -1.34));
  ctx.bezierCurveTo(...P(-0.5, -1.0), ...P(-1, -0.62), ...P(-1, 0.05));
  ctx.closePath();
}

/** The letters G and H from the school crest, used on the foil crest and the wax die. */
const MONOGRAM = "GH";

/** Set a 600-weight font at `px`, shrunk if the monogram would be wider than `maxW` (keeps it inside the shield). */
function fitMonogram(ctx: CanvasRenderingContext2D, px: number, family: string, maxW: number) {
  ctx.font = `600 ${px}px ${family}`;
  const w = ctx.measureText(MONOGRAM).width;
  if (w > maxW) ctx.font = `600 ${Math.floor((px * maxW) / w)}px ${family}`;
}

/* ───────────────────────── constants ───────────────────────── */
const PW = 1.5,
  PH = 2.1; // letter size in world units (portrait, A5-ish)
const TW = 1536,
  TH = 2150; // letter texture size
const PAPER_Y = 0.004;
const SEAL_LOCAL = new THREE.Vector2(0, -0.5); // main seal, letter-plane coords (x right, y up)
const SEAL_R = 0.235,
  DIE_R = 0.172;
const PLATEAU = 0.024,
  RELIEF_H = 0.009,
  LIP = 0.037;
/** Molten drop: a low, irregular puddle rather than a tall glossy dome. */
const DOME_H = 0.052;
const MAX_SEALS = 7;
const HOVER = 0.36;
const STAMP_TOP = 0.92;
const STAMP_R = 0.19;
const KEY_I = 3.4;
/** Printed regions of the letter (letter-plane coords): seals never land on them, the stamp never hovers over them. */
const TEXT_ZONES = [
  { x0: -0.56, x1: 0.56, y0: -0.13, y1: 0.9 }, // crest, name, Admissions 2026–27, OPEN
  { x0: -0.6, x1: 0.6, y0: -0.94, y1: -0.83 }, // footer line
];
/** Whole printed block (inside the foil frame), for the stamp's screen-space hover test. */
const PRINT_BLOCK = { x0: -0.68, x1: 0.68, y0: -0.97, y1: 0.97 };
const WAXES = {
  oxblood: { base: "#6e1516", sheen: "#b0392c" },
  orange: { base: "#b5401d", sheen: "#ec6a38" },
  green: { base: "#103b2c", sheen: "#3f8a68" },
} as const;
const WAX_ORDER = ["oxblood", "orange", "green"] as const;

type Seal = {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  fx: number;
  fz: number;
  onPaper: boolean;
  press: number;
  grow: number;
  hitAt: number;
  fade: number;
  dying: boolean;
  y0: number;
};
type Job = {
  x: number;
  z: number;
  t0: number;
  seal: Seal;
  intro: boolean;
  J: { A: number; U: number; D: number; P: number; H: number; L: number };
  from: THREE.Vector3;
  hit: boolean;
};

declare global {
  interface Window {
    __seal?: { holdAt: number | null; frameTimes: number[]; readonly frames: number; readonly t: number; readonly started: boolean; seals: () => number; stampPx: () => { x: number; y: number }[]; stampBox: (client?: boolean) => { x0: number; x1: number; y0: number; y1: number; s: number } };
  }
}

/* ═════════════════════════ engine ═════════════════════════ */
export async function createSealScene(o: SealOptions): Promise<SealHandle | null> {
  const RM = o.reduced;
  const R = rng(20130401);
  const bin: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T): T => {
    bin.push(x);
    return x;
  };
  let disposed = false;
  let goSignal = false;
  let dirty = true;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const portraitMQ = matchMedia("(max-aspect-ratio: 1/1)");

  // probe first, so a device without WebGL2 gets the static card without three.js logging errors
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) {
    o.onFail();
    return null;
  }
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  const canvas = document.createElement("canvas");
  canvas.className = "c-sh__canvas";
  canvas.setAttribute("aria-hidden", "true");
  o.host.prepend(canvas);

  /* ── renderer ── */
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false });
    if (!renderer.capabilities.isWebGL2) throw new Error("webgl2");
  } catch {
    canvas.remove();
    o.onFail();
    return null;
  }
  renderer.setClearColor(0x030806, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const W = () => Math.max(1, o.host.clientWidth);
  const Hh = () => Math.max(1, o.host.clientHeight);
  const small = () => W() < 760 || coarse;
  const DPR = () => Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 2);

  // fonts for the letter's type (don't wait forever)
  const F = o.fonts;
  await Promise.race([
    Promise.all([
      document.fonts.load(`italic 400 100px ${F.display}`),
      document.fonts.load(`500 100px ${F.display}`),
      document.fonts.load(`600 100px ${F.display}`),
      document.fonts.load(`600 40px ${F.label}`),
    ]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => {});
  if (disposedEarly()) return null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030806);
  const camera = new THREE.PerspectiveCamera(24, W() / Hh(), 0.5, 60);

  /* ── studio environment (softboxes) ── */
  {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x000000);
    const box = (w: number, h: number, color: number, k: number, pos: [number, number, number]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(12, 5, 0xfff1d8, 3.2, [0, 6, -7]); // big warm softbox behind / above (glossy top reflections)
    box(2, 9, 0xffe2b8, 5.0, [-8, 3, 0]); // tall strip, left
    box(1.2, 7, 0xfff6ea, 3.0, [7, 4, -2]); // thin rim strip, right
    box(8, 8, 0xfff4e4, 1.3, [0, 9, 1]); // overhead
    box(10, 3, 0x2a6a50, 0.35, [0, 1, 9]); // green bounce behind camera
    box(30, 30, 0x0e3a2c, 0.12, [0, -6, 0]); // baize floor
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(env, 0.02);
    keep(envRT);
    scene.environment = envRT.texture;
    pmrem.dispose();
    env.traverse((m) => {
      if (m instanceof THREE.Mesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
  }
  await yieldFrame();
  if (disposedEarly()) return null;

  /* ── textures ── */
  const tex = (cv: HTMLCanvasElement, srgb: boolean) => {
    const t = keep(new THREE.CanvasTexture(cv));
    t.anisotropy = maxAniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  function paperTextures() {
    const c = mkCanvas(TW, TH);
    const x = ctx2d(c);
    x.fillStyle = "#efe9d9";
    x.fillRect(0, 0, TW, TH);
    x.globalCompositeOperation = "multiply";
    const m = mkCanvas(TW, TH);
    paintNoise(ctx2d(m), TW, TH, R, { octaves: 5, base: 5, alpha: 0.9, tint: [255, 246, 228] });
    x.globalAlpha = 0.16;
    x.filter = "blur(18px)";
    x.drawImage(m, 0, 0);
    x.filter = "none";
    x.globalAlpha = 1;
    x.globalCompositeOperation = "source-over";
    for (let i = 0; i < 16000; i++) {
      const px = R() * TW,
        py = R() * TH,
        len = 4 + R() * 26,
        a = R() * Math.PI * 2,
        bend = (R() - 0.5) * 10;
      const dark = R() < 0.7;
      x.strokeStyle = dark ? `rgba(120,98,66,${0.03 + R() * 0.07})` : `rgba(255,253,246,${0.1 + R() * 0.2})`;
      x.lineWidth = 0.6 + R() * 1.1;
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + Math.cos(a) * len * 0.5 - Math.sin(a) * bend, py + Math.sin(a) * len * 0.5 + Math.cos(a) * bend, px + Math.cos(a) * len, py + Math.sin(a) * len);
      x.stroke();
    }
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(110,90,60,${0.08 + R() * 0.12})`;
      x.beginPath();
      x.arc(R() * TW, R() * TH, 0.8 + R() * 1.4, 0, 7);
      x.fill();
    }
    const eg = 60;
    for (const [x0, y0, x1, y1, w, h] of [
      [0, 0, eg, 0, eg, TH],
      [TW, 0, TW - eg, 0, eg, TH],
      [0, 0, 0, eg, TW, eg],
      [0, TH, 0, TH - eg, TW, eg],
    ]) {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(196,170,120,0.35)");
      g.addColorStop(1, "rgba(196,170,120,0)");
      x.fillStyle = g;
      x.fillRect(Math.min(x0, x1), Math.min(y0, y1), w, h);
    }

    // deckle alpha
    const a = mkCanvas(TW / 2, TH / 2);
    const ax = ctx2d(a);
    ax.fillStyle = "#000";
    ax.fillRect(0, 0, a.width, a.height);
    const W2 = a.width,
      H2 = a.height,
      inset = 9;
    const edge = (n: number, f: (t: number, d: number) => [number, number]) => {
      const out: [number, number][] = [];
      const ph1 = R() * 9,
        ph2 = R() * 9;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        out.push(f(t, inset + Math.sin(t * 23 + ph1) * 2.2 + Math.sin(t * 61 + ph2) * 1.4 + (R() - 0.5) * 3.2));
      }
      return out;
    };
    const pts = [
      ...edge(260, (t, d) => [lerp(inset, W2 - inset, t), d]),
      ...edge(360, (t, d) => [W2 - d, lerp(inset, H2 - inset, t)]),
      ...edge(260, (t, d) => [lerp(W2 - inset, inset, t), H2 - d]),
      ...edge(360, (t, d) => [d, lerp(H2 - inset, inset, t)]),
    ];
    ax.filter = "blur(0.8px)";
    ax.fillStyle = "#fff";
    ax.beginPath();
    pts.forEach(([px, py], i) => (i ? ax.lineTo(px, py) : ax.moveTo(px, py)));
    ax.closePath();
    ax.fill();
    ax.filter = "none";

    // height → normal: fibres + tooth
    const hc = mkCanvas(1024, 1434);
    const hx = ctx2d(hc);
    hx.fillStyle = "#808080";
    hx.fillRect(0, 0, hc.width, hc.height);
    paintNoise(hx, hc.width, hc.height, R, { octaves: 3, base: 40, alpha: 0.35 });
    for (let i = 0; i < 9000; i++) {
      const px = R() * hc.width,
        py = R() * hc.height,
        len = 3 + R() * 18,
        ang = R() * 7;
      hx.strokeStyle = R() < 0.5 ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.18)";
      hx.lineWidth = 0.7 + R();
      hx.beginPath();
      hx.moveTo(px, py);
      hx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
      hx.stroke();
    }
    const id = hx.getImageData(0, 0, hc.width, hc.height);
    for (let i = 0; i < id.data.length; i += 4) id.data[i] += (R() - 0.5) * 34;
    hx.putImageData(id, 0, 0);
    const nrm = heightToNormal(hc, 2.2);
    return { map: tex(c, true), alpha: tex(a, false), normal: tex(nrm, false) };
  }

  /** Letter type. R = coverage, G = reveal order (premultiplied), B = ink flag (premultiplied). */
  function letterType() {
    const c = mkCanvas(TW, TH);
    const x = ctx2d(c);
    x.fillStyle = "#000";
    x.fillRect(0, 0, TW, TH);
    const col = (ord: number, ink = false) => `rgb(255,${Math.round(clamp(ord) * 255)},${ink ? 255 : 0})`;
    const grad = (x0: number, y0: number, x1: number, y1: number, o0: number, o1: number, ink = false) => {
      const g = x.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, col(o0, ink));
      g.addColorStop(1, col(o1, ink));
      return g;
    };
    const line = (x0: number, y0: number, x1: number, y1: number, o0: number, o1: number, w: number, ink = false) => {
      x.strokeStyle = grad(x0, y0, x1, y1, o0, o1, ink);
      x.lineWidth = w;
      x.lineCap = "butt";
      x.beginPath();
      x.moveTo(x0, y0);
      x.lineTo(x1, y1);
      x.stroke();
    };
    const spacing = (v: string) => {
      (x as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = v;
    };
    const text = (str: string, font: string, y: number, o0: number, o1: number, ink = false, sp = "0px") => {
      x.font = font;
      spacing(sp);
      x.textAlign = "center";
      x.textBaseline = "alphabetic";
      const maxW = TW - 2 * 130; // stay inside the inner foil frame
      const w = Math.min(maxW, x.measureText(str).width);
      x.fillStyle = grad(TW / 2 - w / 2, 0, TW / 2 + w / 2, 0, o0, o1, ink);
      x.fillText(str, TW / 2, y, maxW);
      spacing("0px");
    };

    // double foil frame, drawn from top centre round both sides to bottom centre
    for (const [ins, w] of [
      [74, 5],
      [92, 1.6],
    ]) {
      const L = ins,
        Rr = TW - ins,
        T = ins,
        B = TH - ins,
        cx = TW / 2;
      const per = (Rr - L) / 2 + (B - T) + (Rr - L) / 2;
      let acc = 0;
      const seg = (a: [number, number], b: [number, number], len: number) => {
        const o0 = (acc / per) * 0.13,
          o1 = ((acc + len) / per) * 0.13;
        line(a[0], a[1], b[0], b[1], o0, o1, w);
        acc += len;
      };
      for (const sx of [-1, 1]) {
        acc = 0;
        const xe = sx < 0 ? L : Rr;
        seg([cx, T], [xe, T], (Rr - L) / 2);
        seg([xe, T], [xe, B], B - T);
        seg([xe, B], [cx, B], (Rr - L) / 2);
      }
      for (const [px, py] of [
        [L, T],
        [Rr, T],
        [L, B],
        [Rr, B],
      ])
        if (w > 2) {
          x.fillStyle = col(0.1);
          x.fillRect(px - 9, py - 9, 18, 18);
        }
    }

    // small foil crest at the head
    x.save();
    const s = 54,
      cy = 238;
    x.lineWidth = 6;
    x.strokeStyle = grad(0, cy - 70, 0, cy + 75, 0.12, 0.2);
    shieldPath(x, TW / 2, cy, s);
    x.stroke();
    fitMonogram(x, 74, F.display, 1.45 * s);
    x.textAlign = "center";
    x.fillStyle = grad(0, cy - 40, 0, cy + 30, 0.15, 0.21);
    x.fillText(MONOGRAM, TW / 2, cy + 26);
    x.restore();

    text(o.text.name.toUpperCase(), `600 48px ${F.label}`, 420, 0.2, 0.3, true, "14px");
    text(o.text.place.toUpperCase(), `600 32px ${F.label}`, 478, 0.27, 0.32, true, "12px");
    line(TW / 2 - 210, 540, TW / 2 - 24, 540, 0.3, 0.34, 2);
    line(TW / 2 + 24, 540, TW / 2 + 210, 540, 0.3, 0.34, 2);
    x.save();
    x.translate(TW / 2, 540);
    x.rotate(Math.PI / 4);
    x.fillStyle = col(0.32);
    x.fillRect(-8, -8, 16, 16);
    x.restore();

    text("Admissions", `italic 400 248px ${F.display}`, 800, 0.34, 0.56);
    {
      x.font = `500 236px ${F.display}`;
      spacing("0px");
      x.textAlign = "left";
      const [ya, yb] = o.text.year.split(/[–-]/);
      const a = ya ?? o.text.year,
        b = yb ?? "";
      const wa = x.measureText(a).width,
        wb = x.measureText(b).width,
        dw = 74,
        gap = 30;
      const L = TW / 2 - (wa + wb + dw + gap * 2) / 2,
        R2 = L + wa + gap * 2 + dw + wb;
      x.fillStyle = grad(L, 0, R2, 0, 0.56, 0.72);
      x.fillText(a, L, 1040);
      x.fillText(b, L + wa + gap * 2 + dw, 1040);
      x.fillRect(L + wa + gap, 1040 - 82, dw, 15); // the dash, as a clean foil bar
      x.textAlign = "center";
    }
    x.font = `600 56px ${F.label}`;
    spacing("24px");
    const ow = x.measureText("OPEN").width;
    spacing("0px");
    line(TW / 2 - ow / 2 - 150, 1150, TW / 2 - ow / 2 - 30, 1150, 0.71, 0.74, 2);
    text("OPEN", `600 56px ${F.label}`, 1170, 0.73, 0.8, true, "24px");
    line(TW / 2 + ow / 2 + 30, 1150, TW / 2 + ow / 2 + 150, 1150, 0.79, 0.82, 2);

    text(`${o.text.name}, ${o.text.place} · Est. ${o.text.founded}`, `italic 500 60px ${F.display}`, 1990, 0.84, 1.0, true);

    const t = keep(new THREE.CanvasTexture(c));
    t.anisotropy = maxAniso;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  }

  function baizeTextures() {
    const S = 1024;
    const c = mkCanvas(S, S);
    const x = ctx2d(c);
    x.fillStyle = "#0e3326";
    x.fillRect(0, 0, S, S);
    const hc = mkCanvas(S, S);
    const hx = ctx2d(hc);
    hx.fillStyle = "#808080";
    hx.fillRect(0, 0, S, S);
    const id = x.getImageData(0, 0, S, S),
      hd = hx.getImageData(0, 0, S, S);
    for (let i = 0; i < S * S; i++) {
      const f = (R() - 0.5) * 26;
      id.data[i * 4] += f * 0.5;
      id.data[i * 4 + 1] += f;
      id.data[i * 4 + 2] += f * 0.75;
      hd.data[i * 4] = 128 + (R() - 0.5) * 180;
    }
    x.putImageData(id, 0, 0);
    hx.putImageData(hd, 0, 0);
    for (let i = 0; i < 5000; i++) {
      const px = R() * S,
        py = R() * S,
        a = R() * 7,
        l = 2 + R() * 7;
      x.strokeStyle = `rgba(${R() < 0.5 ? "120,170,140" : "6,30,22"},${0.08 + R() * 0.1})`;
      x.lineWidth = 0.7;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
      x.stroke();
    }
    const blurred = mkCanvas(S, S);
    const bx = ctx2d(blurred);
    bx.filter = "blur(0.6px)";
    bx.drawImage(hc, 0, 0);
    const nrm = heightToNormal(blurred, 1.6, true);
    const map = tex(c, true);
    const nt = tex(nrm, false);
    for (const t of [map, nt]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(9, 9);
    }
    return { map, normal: nt };
  }

  /** Crest die relief for the wax: white = raised in the wax. */
  function crestRelief() {
    const S = 1024,
      C = S / 2;
    const c = mkCanvas(S, S);
    const x = ctx2d(c);
    x.fillStyle = "#000";
    x.fillRect(0, 0, S, S);
    const g = (v: number) => `rgb(${v * 255},${v * 255},${v * 255})`;
    x.strokeStyle = g(1);
    x.lineWidth = 22;
    x.beginPath();
    x.arc(C, C, 0.935 * C, 0, 7);
    x.stroke();
    x.fillStyle = g(0.85);
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      x.beginPath();
      x.arc(C + Math.cos(a) * 0.855 * C, C + Math.sin(a) * 0.855 * C, 6.5, 0, 7);
      x.fill();
    }
    x.strokeStyle = g(0.9);
    x.lineWidth = 5;
    x.beginPath();
    x.arc(C, C, 0.62 * C, 0, 7);
    x.stroke();
    const ring = `${o.text.name.toUpperCase()} • ${o.text.place.toUpperCase()} • ${o.text.roman} • `;
    x.font = `600 58px ${F.display}`;
    x.fillStyle = g(0.95);
    x.textAlign = "center";
    x.textBaseline = "middle";
    const chars = [...ring];
    const ws = chars.map((ch) => x.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0);
    const rT = 0.735 * C,
      k = (Math.PI * 2 * rT) / total;
    let acc = 0;
    chars.forEach((ch, i) => {
      const a = -Math.PI / 2 + ((acc + ws[i] / 2) * k) / rT;
      acc += ws[i];
      x.save();
      x.translate(C + Math.cos(a) * rT, C + Math.sin(a) * rT);
      x.rotate(a + Math.PI / 2);
      x.scale(k * 0.93, 1);
      x.fillText(ch, 0, 0);
      x.restore();
    });
    const s = 128,
      cy = C + 6;
    x.fillStyle = g(0.38);
    shieldPath(x, C, cy, s);
    x.fill();
    x.strokeStyle = g(1);
    x.lineWidth = 14;
    shieldPath(x, C, cy, s);
    x.stroke();
    x.fillStyle = g(1);
    fitMonogram(x, 178, F.display, 1.45 * s);
    x.textBaseline = "alphabetic";
    x.fillText(MONOGRAM, C, cy + 0.12 * s + 52);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.82 - (0.64 * i) / 6),
        px = C + Math.cos(a) * 0.52 * s,
        py = cy - (0.12 + Math.sin(a) * 0.62) * s;
      x.beginPath();
      for (let j = 0; j < 10; j++) {
        const b = Math.PI / 2 + (j * Math.PI) / 5,
          rr = (j % 2 ? 0.45 : 1) * 11;
        x.lineTo(px + rr * Math.cos(b), py - rr * Math.sin(b));
      }
      x.closePath();
      x.fill();
    }
    x.fillStyle = g(0.8);
    for (const side of [-1, 1])
      for (let i = 0; i < 15; i++) {
        const t = i / 14,
          a = -Math.PI / 2 - side * (0.18 + t * 2.0),
          r = 1.42 + Math.sin(t * Math.PI) * 0.06;
        const px = Math.cos(a) * r,
          py = Math.sin(a) * r * 1.02 - 0.05;
        const tangent = a + (side > 0 ? -Math.PI / 2 : Math.PI / 2),
          alt = i % 2 ? 1 : -1;
        const rot = tangent - Math.PI / 2 + alt * 0.62,
          sc = (1.05 - t * 0.45) * s;
        x.save();
        x.translate(C + px * s, cy - py * s);
        x.rotate(-rot);
        x.scale(sc, -sc);
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(0.075, 0.13, 0, 0.27);
        x.quadraticCurveTo(-0.075, 0.13, 0, 0);
        x.fill();
        x.restore();
      }
    const b = mkCanvas(S, S);
    const bx = ctx2d(b);
    bx.filter = "blur(2.6px)";
    bx.drawImage(c, 0, 0);
    const d = bx.getImageData(0, 0, S, S).data;
    const H = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) H[i] = d[i * 4] / 255;
    return { canvas: b, data: H, size: S };
  }

  /* ── scene ── */
  const frame = new THREE.Group(); // desk frame: the letter lies square in it; yawed for composition
  frame.rotation.y = -0.13;
  scene.add(frame);

  const baize = baizeTextures();
  await yieldFrame();
  if (disposedEarly()) return null;
  const desk = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(18, 18)),
    keep(new THREE.MeshPhysicalMaterial({ map: baize.map, normalMap: baize.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.94, metalness: 0, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x2c6a51), envMapIntensity: 0.1 })),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  function blurShadowTex(w: number, h: number, pad: number, blur: number, round: number) {
    const c = mkCanvas(w + pad * 2, h + pad * 2);
    const x = ctx2d(c);
    x.filter = `blur(${blur}px)`;
    x.fillStyle = "#000";
    x.beginPath();
    x.roundRect(pad, pad, w, h, round);
    x.fill();
    return keep(new THREE.CanvasTexture(c));
  }
  const ao = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW * 1.4, PH * 1.286)), keep(new THREE.MeshBasicMaterial({ map: blurShadowTex(300, 420, 60, 18, 6), transparent: true, opacity: 0.85, depthWrite: false })));
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.0006;
  frame.add(ao);

  // letter
  const ptex = paperTextures();
  await yieldFrame();
  if (disposedEarly()) return null;
  const typeTex = letterType();
  const paperU = {
    uText: { value: typeTex },
    uReveal: { value: 0 },
    uTexel: { value: new THREE.Vector2(1.5 / TW, 1.5 / TH) },
    uFoil: { value: new THREE.Color("#c99540") },
    uInk: { value: new THREE.Color("#0f2a1f") },
    uFlutter: { value: 0 },
    uDent: { value: new THREE.Vector3(SEAL_LOCAL.x, SEAL_LOCAL.y, 0) },
    uWave: { value: new THREE.Vector4(0, 0, 9, 0) },
    uShimmer: { value: -2 },
  };
  const DISP_GLSL = /* glsl */ `
uniform float uFlutter; uniform vec3 uDent; uniform vec4 uWave;
float paperDisp(vec2 p){
  float nx = p.x / ${(PW / 2).toFixed(3)}, ny = p.y / ${(PH / 2).toFixed(3)};
  float h = 0.010 * ny * ny + 0.004 * nx * nx;
  float c = max(0.0, (nx * 0.62 - ny * 0.38) - 0.56) / 0.44;
  h += 0.055 * c * c;
  float c2 = max(0.0, (-nx * 0.55 + ny * 0.45) - 0.7) / 0.3;
  h += 0.018 * c2 * c2;
  h += uFlutter * 0.035 * (nx * nx * 0.6 + ny * ny);
  float d = distance(p, uDent.xy);
  h -= uDent.z * exp(-d * d / 0.03);
  float wd = distance(p, uWave.xy) - uWave.z * 1.5;
  h += uWave.w * exp(-wd * wd / 0.0035) * exp(-uWave.z * 2.2) * smoothstep(0.0, 0.08, uWave.z);
  return max(h, -0.0032);
}`;
  function paperDispJS(px: number, py: number, flutter = 0) {
    const nx = px / (PW / 2),
      ny = py / (PH / 2);
    let h = 0.01 * ny * ny + 0.004 * nx * nx;
    const c = Math.max(0, nx * 0.62 - ny * 0.38 - 0.56) / 0.44;
    h += 0.055 * c * c;
    const c2 = Math.max(0, -nx * 0.55 + ny * 0.45 - 0.7) / 0.3;
    h += 0.018 * c2 * c2;
    h += flutter * 0.035 * (nx * nx * 0.6 + ny * ny);
    return h;
  }
  const paperMat = keep(
    new THREE.MeshPhysicalMaterial({
      map: ptex.map,
      alphaMap: ptex.alpha,
      alphaTest: 0.5,
      normalMap: ptex.normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.84,
      metalness: 0,
      sheen: 0.18,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xfff6e2),
      envMapIntensity: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  paperMat.alphaToCoverage = true;
  paperMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, paperU);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\n" + DISP_GLSL)
      .replace(
        "#include <beginnormal_vertex>",
        /* glsl */ `
      float e_ = 0.004; float h0_ = paperDisp(position.xy);
      vec3 objectNormal = normalize(vec3(-(paperDisp(position.xy + vec2(e_, 0.0)) - h0_) / e_, -(paperDisp(position.xy + vec2(0.0, e_)) - h0_) / e_, 1.0));`,
      )
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.xy, position.z + paperDisp(position.xy));");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
      uniform sampler2D uText; uniform float uReveal; uniform vec2 uTexel; uniform vec3 uFoil; uniform vec3 uInk; uniform float uShimmer;
      float shownAt(vec2 uv){ vec4 t = texture2D(uText, uv); float o = t.g / max(t.r, 0.004); return t.r * smoothstep(0.0, 0.012, uReveal - o); }`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `#include <map_fragment>
      vec4 tt_ = texture2D(uText, vMapUv);
      float ord_ = tt_.g / max(tt_.r, 0.004);
      float ink_ = step(0.5, tt_.b / max(tt_.r, 0.004));
      float shown_ = tt_.r * smoothstep(0.0, 0.012, uReveal - ord_);
      float hot_ = tt_.r * (1.0 - ink_) * step(ord_, uReveal) * (1.0 - smoothstep(0.0, 0.045, uReveal - ord_));
      float foil_ = shown_ * (1.0 - ink_);
      float inkA_ = shown_ * ink_;
      diffuseColor.rgb = mix(diffuseColor.rgb, uInk, inkA_);
      diffuseColor.rgb = mix(diffuseColor.rgb, uFoil, foil_);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.24, foil_); roughnessFactor = mix(roughnessFactor, 0.9, inkA_);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 1.0, foil_);")
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
      vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
      mapN.xy *= normalScale * (1.0 - foil_ * 0.85);
      float hL_ = shownAt(vMapUv - vec2(uTexel.x, 0.0)), hR_ = shownAt(vMapUv + vec2(uTexel.x, 0.0));
      float hD_ = shownAt(vMapUv - vec2(0.0, uTexel.y)), hU_ = shownAt(vMapUv + vec2(0.0, uTexel.y));
      mapN.xy += vec2(hR_ - hL_, hU_ - hD_) * 0.9;
      normal = normalize( tbn * mapN );`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.62, 0.25) * hot_ * 2.4;\n float shx_ = (vMapUv.x * 0.55 + (1.0 - vMapUv.y) - uShimmer) / 0.05; float sh_ = exp(-shx_ * shx_);\n totalEmissiveRadiance += vec3(1.0, 0.8, 0.45) * sh_ * foil_ * 1.5 + uFoil * foil_ * 0.05;",
      );
  };
  const paper = new THREE.Mesh(keep(new THREE.PlaneGeometry(PW, PH, 90, 126)), paperMat);
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = PAPER_Y;
  paper.castShadow = true;
  paper.receiveShadow = true;
  const paperDepth = keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: ptex.alpha, alphaTest: 0.5 }));
  paperDepth.onBeforeCompile = (sh) => {
    sh.uniforms.uFlutter = paperU.uFlutter;
    sh.uniforms.uDent = paperU.uDent;
    sh.uniforms.uWave = paperU.uWave;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + DISP_GLSL).replace("#include <begin_vertex>", "vec3 transformed = vec3(position.xy, position.z + paperDisp(position.xy));");
  };
  paper.customDepthMaterial = paperDepth;
  frame.add(paper);

  // letter-plane (x,y) → frame (x, *, -y)
  const surfaceY = (fx: number, fz: number, flutter = 0) => {
    const px = fx,
      py = -fz;
    if (Math.abs(px) < PW / 2 - 0.01 && Math.abs(py) < PH / 2 - 0.01) return PAPER_Y + paperDispJS(px, py, flutter);
    return 0;
  };

  /* ── wax seal ── */
  await yieldFrame();
  if (disposedEarly()) return null;
  const relief = crestRelief();
  const crestNormal = tex(heightToNormal(relief.canvas, 7), false);

  function sampleRelief(u: number, v: number) {
    const S = relief.size;
    const fx = clamp(u) * (S - 1),
      fy = clamp(1 - v) * (S - 1);
    const x0 = Math.floor(fx),
      y0 = Math.floor(fy),
      x1 = Math.min(S - 1, x0 + 1),
      y1 = Math.min(S - 1, y0 + 1),
      tx = fx - x0,
      ty = fy - y0;
    const D = relief.data;
    return lerp(lerp(D[y0 * S + x0], D[y0 * S + x1], tx), lerp(D[y1 * S + x0], D[y1 * S + x1], tx), ty);
  }

  function buildSealGeometry(seed: number) {
    const r = rng(seed);
    const N = 150,
      S = 256;
    const ph = Array.from({ length: 8 }, () => r() * 6.283);
    const rEdge = (a: number) => SEAL_R * (1 + 0.05 * Math.sin(3 * a + ph[0]) + 0.035 * Math.sin(5 * a + ph[1]) + 0.022 * Math.sin(8 * a + ph[2]) + 0.012 * Math.sin(13 * a + ph[3]) + 0.006 * Math.sin(21 * a + ph[4]));
    // molten puddle: wider and lumpier than a sweet, with a lopsided crown
    const rDome = (a: number) => SEAL_R * 0.76 * (1 + 0.11 * Math.sin(2 * a + ph[6]) + 0.08 * Math.sin(3 * a + ph[0]) + 0.05 * Math.sin(5 * a + ph[1]) + 0.025 * Math.sin(9 * a + ph[2]) + 0.012 * Math.sin(15 * a + ph[3]));
    const lipN = (a: number) => 1 + 0.16 * Math.sin(4 * a + ph[5]) + 0.08 * Math.sin(9 * a + ph[2]) + 0.05 * Math.sin(17 * a + ph[3]);
    const cnt = 1 + N * S;
    const pos = new Float32Array(cnt * 3),
      pre = new Float32Array(cnt * 3),
      uv = new Float32Array(cnt * 2),
      colr = new Float32Array(cnt * 3);
    const pressedH = (rad: number, a: number, px: number, pz: number) => {
      const re = rEdge(a);
      const u = 0.5 + px / (2 * DIE_R),
        v = 0.5 - pz / (2 * DIE_R);
      const inner = PLATEAU + RELIEF_H * 0.7 * (rad < DIE_R ? sampleRelief(u, v) : 0);
      const t = clamp((rad - DIE_R) / (re - DIE_R));
      const lip = LIP * lipN(a) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.0)), 0.5) * (0.82 + 0.18 * (1 - t));
      const w = smooth(DIE_R - 0.003, DIE_R + 0.005, rad);
      return lerp(inner, lip, w);
    };
    const put = (i: number, s: number, a: number) => {
      const re = rEdge(a),
        rp = s * re,
        px = Math.cos(a) * rp,
        pz = Math.sin(a) * rp;
      const hp = pressedH(rp, a, px, pz) + 0.0008;
      const rd = s * rDome(a);
      // flat-topped puddle with a rolled meniscus edge; the crown leans to one side
      const lean = 1 + 0.16 * s * Math.sin(a + ph[7]);
      const hd = DOME_H * Math.pow(Math.max(0, 1 - Math.pow(s, 3.2)), 0.5) * (1 - 0.22 * s * s) * lean + 0.0008;
      pos.set([Math.cos(a) * rd, hd, Math.sin(a) * rd], i * 3);
      pre.set([px, hp, pz], i * 3);
      uv.set([0.5 + px / (2 * DIE_R), 0.5 - pz / (2 * DIE_R)], i * 2);
      const thin = 1 - smooth(0.0, 0.016, hp - 0.0008);
      let k = lerp(1, 1.7, thin * 0.8);
      if (rp < DIE_R) k *= 0.8;
      colr.set([k, k * 0.96, k * 0.94], i * 3);
    };
    put(0, 0, 0);
    for (let i = 1; i <= N; i++) for (let j = 0; j < S; j++) put(1 + (i - 1) * S + j, i / N, (j / S) * Math.PI * 2);
    const idx: number[] = [];
    for (let j = 0; j < S; j++) idx.push(0, 1 + ((j + 1) % S), 1 + j);
    for (let i = 1; i < N; i++)
      for (let j = 0; j < S; j++) {
        const a = 1 + (i - 1) * S + j,
          b = 1 + (i - 1) * S + ((j + 1) % S),
          c = 1 + i * S + j,
          d = 1 + i * S + ((j + 1) % S);
        idx.push(a, b, c, b, d, c);
      }
    const gP = new THREE.BufferGeometry();
    gP.setAttribute("position", new THREE.BufferAttribute(pre, 3));
    gP.setIndex(idx);
    gP.computeVertexNormals();
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.BufferAttribute(colr, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.morphAttributes.position = [new THREE.BufferAttribute(pre, 3)];
    g.morphAttributes.normal = [gP.getAttribute("normal")];
    gP.dispose();
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius = SEAL_R * 1.5;
    return g;
  }
  const sealGeos = [101, 202, 303].map(buildSealGeometry);
  const sealBaseMat = keep(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      normalMap: crestNormal,
      normalScale: new THREE.Vector2(0, 0),
      envMapIntensity: 1.2,
      sheen: 0.3,
      sheenRoughness: 0.4,
    }),
  );
  /** Wax extras: a cooling sheen that glides across, a hot glow at the thin rim right after the press,
   *  and while molten a thick, light-swallowing body (darker where deep, lighter at the thin edge). */
  function waxMaterial(colour: keyof typeof WAXES) {
    const m = sealBaseMat.clone();
    m.color.set(WAXES[colour].base);
    m.sheenColor.set(WAXES[colour].sheen);
    const u = { uSweep: { value: -9 }, uHeat: { value: 0 }, uMolten: { value: 0 } };
    m.userData.u = u;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, m.userData.u);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vSw; varying float vH;")
        .replace("#include <morphtarget_vertex>", "#include <morphtarget_vertex>\n vSw = (transformed.x * 0.7 - transformed.z) / 0.3; vH = transformed.y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vSw; varying float vH; uniform float uSweep; uniform float uHeat; uniform float uMolten;")
        .replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          float deep_ = smoothstep(0.004, ${DOME_H.toFixed(3)}, vH);
          diffuseColor.rgb *= mix(1.0, mix(1.25, 0.55, deep_), uMolten);`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          /* glsl */ `#include <emissivemap_fragment>
        float bx_ = (vSw - uSweep) * 3.2; float band_ = exp(-bx_ * bx_);
        totalEmissiveRadiance += vec3(1.0, 0.86, 0.72) * band_ * 0.28 * (0.35 + 0.65 * smoothstep(0.018, 0.034, vH));
        totalEmissiveRadiance += vec3(1.0, 0.24, 0.04) * uHeat * (1.0 - smoothstep(0.0, 0.026, vH)) * 0.55;
        totalEmissiveRadiance += diffuseColor.rgb * vec3(0.9, 0.25, 0.12) * uMolten * (1.0 - smoothstep(0.0, 0.02, vH)) * 0.35;`,
        );
    };
    return m;
  }

  const seals: Seal[] = [];
  let sealCount = 0;
  const clock = { t: 0, last: performance.now() };
  function addSeal(fx_: number, fz_: number, { grow = 0, pressed = 0, rot = (R() - 0.5) * 1.2 } = {}) {
    const colour = WAX_ORDER[sealCount % WAX_ORDER.length];
    const mat = waxMaterial(colour);
    const m = new THREE.Mesh(sealGeos[sealCount % sealGeos.length], mat);
    sealCount++;
    m.morphTargetInfluences = [pressed];
    m.castShadow = true;
    m.receiveShadow = true;
    m.rotation.y = rot;
    const base = surfaceY(fx_, fz_);
    const y0 = (seals.length % 4) * 0.0005;
    m.position.set(fx_, base + y0, fz_);
    m.scale.setScalar(Math.max(0.001, grow));
    const s: Seal = { mesh: m, fx: fx_, fz: fz_, onPaper: base > 0, press: pressed, grow, hitAt: -9, fade: 0, dying: false, y0 };
    frame.add(m);
    seals.push(s);
    // retire the oldest beyond the cap (the first, ceremonial one stays)
    const alive = seals.filter((q) => !q.dying);
    if (alive.length > MAX_SEALS) {
      const old = alive[1];
      old.dying = true;
      old.mesh.material.transparent = true;
      old.mesh.material.needsUpdate = true;
    }
    return s;
  }

  /* ── stamp ── */
  const stamp = new THREE.Group();
  const stampMats: THREE.MeshPhysicalMaterial[] = [];
  {
    const v = (pts: number[][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
    const brass = keep(new THREE.MeshPhysicalMaterial({ color: 0xd2a75c, metalness: 1, roughness: 0.24, envMapIntensity: 1.25, clearcoat: 0.4, clearcoatRoughness: 0.2 }));
    const lacquer = keep(new THREE.MeshPhysicalMaterial({ color: 0x0c3326, metalness: 0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 }));
    stampMats.push(brass, lacquer);
    const die = keep(
      new THREE.LatheGeometry(
        v([
          [0.0, 0.0], [0.168, 0.0], [0.177, 0.004], [0.181, 0.014], [0.181, 0.07], [0.176, 0.079], [0.152, 0.088], [0.124, 0.102], [0.1, 0.124],
          [0.088, 0.152], [0.088, 0.164], [0.1, 0.171], [0.116, 0.178], [0.121, 0.19], [0.116, 0.203], [0.099, 0.211], [0.082, 0.218], [0.08, 0.236],
        ]),
        96,
      ),
    );
    const handle = keep(
      new THREE.LatheGeometry(
        v([
          [0.08, 0.236], [0.086, 0.246], [0.08, 0.262], [0.066, 0.3], [0.06, 0.35], [0.064, 0.41], [0.082, 0.48], [0.108, 0.56], [0.124, 0.63],
          [0.127, 0.68], [0.12, 0.735], [0.098, 0.785], [0.07, 0.818], [0.056, 0.836],
        ]),
        96,
      ),
    );
    const fin = keep(
      new THREE.LatheGeometry(
        v([
          [0.056, 0.836], [0.066, 0.842], [0.07, 0.856], [0.063, 0.868], [0.045, 0.878], [0.03, 0.893], [0.033, 0.905], [0.02, 0.918], [0.0, 0.922],
        ]),
        64,
      ),
    );
    for (const [g, m] of [
      [die, brass],
      [handle, lacquer],
      [fin, brass],
    ] as const) {
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      stamp.add(mesh);
    }
  }
  frame.add(stamp);
  const blobTex = (() => {
    const c = mkCanvas(128, 128);
    const x = ctx2d(c);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.55, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return keep(new THREE.CanvasTexture(c));
  })();
  const blobMat = keep(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  const blob = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 2;
  frame.add(blob);

  /* ── lights ── */
  const key = new THREE.SpotLight(0xfff0d8, KEY_I, 0, 0.36, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.00012;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 16;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xbfe0cf, 0.25);
  rim.position.set(4, 2.5, -4);
  scene.add(rim);

  /* ── post: DoF + tone map + grain ── */
  const rt = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true }));
  rt.depthTexture = keep(new THREE.DepthTexture(4, 4));
  const TAPS = small() ? 14 : 26;
  const post = keep(
    new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: rt.texture },
        tDepth: { value: rt.depthTexture },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uFocus: { value: 5 },
        uAperture: { value: 40 },
        uMaxBlur: { value: 10 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uExposure: { value: 1.0 },
        uTime: { value: 0 },
        uFade: { value: 0 },
        uVig: { value: 0.55 },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */ `
    #include <packing>
    varying vec2 vUv;
    uniform sampler2D tColor; uniform sampler2D tDepth;
    uniform float uNear, uFar, uFocus, uAperture, uMaxBlur, uExposure, uTime, uFade, uVig; uniform vec2 uRes;
    float dist(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
    float coc(float d){ return min(abs(1.0 / uFocus - 1.0 / d) * uAperture, uMaxBlur); }
    vec3 aces(vec3 v){
      const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
      const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
      v *= uExposure / 0.6; v = I * v;
      vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
      return clamp(O * (a / b), 0.0, 1.0);
    }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      float d0 = dist(vUv); float c0 = coc(d0);
      vec3 acc = texture2D(tColor, vUv).rgb; float ws = 1.0;
      if (c0 > 0.35) {
        for (int i = 0; i < ${TAPS}; i++) {
          float fi = float(i) + 0.5;
          float r = sqrt(fi / float(${TAPS}));
          float a = fi * 2.39996323;
          vec2 o = vec2(cos(a), sin(a)) * r * c0 / uRes;
          float ds = dist(vUv + o); float cs = coc(ds);
          float w = ds < d0 ? clamp(cs / max(r * c0, 0.001), 0.0, 1.0) : 1.0;
          acc += texture2D(tColor, vUv + o).rgb * w; ws += w;
        }
      }
      vec3 col = acc / ws;
      col = aces(col);
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      col *= mix(1.0, smoothstep(1.15, 0.2, length(q)), uVig);
      col = srgb(col);
      col += (hash(vUv * uRes + fract(uTime) * 91.0) - 0.5) * 0.022;
      gl_FragColor = vec4(col * uFade, 1.0);
    }`,
      depthTest: false,
      depthWrite: false,
    }),
  );
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), post));

  /* ── gold sparks + motes (points with their own bokeh) ── */
  const pointsVS = /* glsl */ `
  attribute float aLife; attribute float aSeed;
  uniform float uScale, uFocus, uAperture, uTime; uniform vec3 uLightPos, uLightDir; uniform float uCone, uMote;
  varying float vL; varying float vS; varying float vSharp; varying float vLit;
  void main(){
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;
    float coc = min(abs(1.0 / uFocus - 1.0 / d) * uAperture * (uMote > 0.5 ? 1.0 : 0.6), 22.0);
    float size = (uMote > 0.5 ? 0.005 + 0.005 * fract(aSeed * 13.1) : (0.007 + 0.009 * fract(aSeed * 7.3)) * (1.0 + 0.8 * smoothstep(0.7, 1.0, aLife))) * uScale / d;
    gl_PointSize = (size + coc) * step(0.001, aLife);
    vSharp = size / (size + coc);
    vL = aLife; vS = aSeed;
    vLit = 1.0;
    if (uMote > 0.5) vLit = smoothstep(uCone, uCone + 0.05, dot(normalize(wp.xyz - uLightPos), uLightDir));
  }`;
  const pointsFS = /* glsl */ `
  uniform float uTime; uniform float uMote;
  varying float vL; varying float vS; varying float vSharp; varying float vLit;
  void main(){
    vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0;
    float disc = mix(smoothstep(1.0, 0.75, r) * 0.9, smoothstep(1.0, 0.0, r), vSharp);
    float tw = 0.55 + 0.45 * sin(uTime * (5.0 + vS * 9.0) + vS * 40.0);
    vec3 col;
    float k;
    if (uMote > 0.5) { col = vec3(1.0, 0.78, 0.48); k = 0.55 * vLit * (0.5 + 0.5 * tw) * vL; }
    else {
      float hot = smoothstep(0.72, 1.0, vL);
      col = mix(vec3(0.92, 0.6, 0.2), vec3(1.0, 0.42, 0.08), hot);
      k = (hot * 3.2 + 0.85 * tw * tw) * pow(max(vL, 1e-4), 0.8);
    }
    k *= vSharp * vSharp * 0.92 + 0.08;
    gl_FragColor = vec4(col * k * disc, 1.0);
  }`;
  const pointsMat = (mote: boolean) =>
    keep(
      new THREE.ShaderMaterial({
        uniforms: {
          uScale: { value: 800 },
          uFocus: post.uniforms.uFocus,
          uAperture: { value: 40 },
          uTime: post.uniforms.uTime,
          uLightPos: { value: new THREE.Vector3() },
          uLightDir: { value: new THREE.Vector3(0, -1, 0) },
          uCone: { value: 0.95 },
          uMote: { value: mote ? 1 : 0 },
        },
        vertexShader: pointsVS,
        fragmentShader: pointsFS,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  const SPARK_N = small() ? 480 : 900;
  const sparks = { pos: new Float32Array(SPARK_N * 3), vel: new Float32Array(SPARK_N * 3), life: new Float32Array(SPARK_N), max: new Float32Array(SPARK_N).fill(1), next: 0 };
  const sparkGeo = keep(new THREE.BufferGeometry());
  const sparkPosAttr = new THREE.BufferAttribute(sparks.pos, 3).setUsage(THREE.DynamicDrawUsage);
  sparkGeo.setAttribute("position", sparkPosAttr);
  const sparkLife = new THREE.BufferAttribute(new Float32Array(SPARK_N), 1).setUsage(THREE.DynamicDrawUsage);
  sparkGeo.setAttribute("aLife", sparkLife);
  sparkGeo.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: SPARK_N }, () => R()), 1));
  const sparkMat = pointsMat(false);
  const sparkPts = new THREE.Points(sparkGeo, sparkMat);
  sparkPts.frustumCulled = false;
  sparkPts.renderOrder = 3;
  frame.add(sparkPts);
  function burst(x: number, y: number, z: number, power: number) {
    const n = Math.round((small() ? 110 : 190) * power);
    for (let k = 0; k < n; k++) {
      const i = sparks.next;
      sparks.next = (sparks.next + 1) % SPARK_N;
      const a = R() * Math.PI * 2,
        r0 = SEAL_R * (0.8 + R() * 0.3),
        sp = (0.7 + Math.pow(R(), 1.4) * 2.3) * (0.7 + power * 0.4);
      sparks.pos.set([x + Math.cos(a) * r0, y + 0.02 + R() * 0.02, z + Math.sin(a) * r0], i * 3);
      sparks.vel.set([Math.cos(a) * sp, (0.35 + R() * 1.5) * (0.6 + power * 0.5), Math.sin(a) * sp], i * 3);
      sparks.max[i] = 1.1 + R() * 1.9;
      sparks.life[i] = sparks.max[i];
    }
  }
  function stepSparks(dt: number) {
    const P = sparks.pos,
      V = sparks.vel,
      L = sparkLife.array as Float32Array;
    const drag = Math.exp(-1.7 * dt);
    for (let i = 0; i < SPARK_N; i++) {
      if (sparks.life[i] <= 0) {
        L[i] = 0;
        continue;
      }
      sparks.life[i] -= dt;
      const j = i * 3;
      V[j + 1] -= 5.2 * dt;
      V[j] *= drag;
      V[j + 1] *= drag;
      V[j + 2] *= drag;
      P[j] += V[j] * dt;
      P[j + 1] += V[j + 1] * dt;
      P[j + 2] += V[j + 2] * dt;
      const g = surfaceY(P[j], P[j + 2]) + 0.003;
      if (P[j + 1] < g) {
        P[j + 1] = g;
        V[j + 1] = Math.abs(V[j + 1]) * 0.22;
        V[j] *= 0.45;
        V[j + 2] *= 0.45;
      }
      L[i] = Math.max(0, sparks.life[i] / sparks.max[i]);
    }
    sparkPosAttr.needsUpdate = true;
    sparkLife.needsUpdate = true;
  }
  const MOTE_N = small() ? 40 : 80;
  const motePos = new Float32Array(MOTE_N * 3),
    moteBase = new Float32Array(MOTE_N * 3);
  for (let i = 0; i < MOTE_N; i++) moteBase.set([(R() - 0.5) * 3.2, 0.12 + R() * 1.9, (R() - 0.5) * 3.2], i * 3);
  const moteGeo = keep(new THREE.BufferGeometry());
  const motePosAttr = new THREE.BufferAttribute(motePos, 3).setUsage(THREE.DynamicDrawUsage);
  moteGeo.setAttribute("position", motePosAttr);
  moteGeo.setAttribute("aLife", new THREE.BufferAttribute(new Float32Array(MOTE_N).fill(1), 1));
  moteGeo.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: MOTE_N }, () => R()), 1));
  const moteMat = pointsMat(true);
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  motes.renderOrder = 4;
  frame.add(motes);
  function stepMotes(t: number) {
    for (let i = 0; i < MOTE_N; i++) {
      const j = i * 3,
        s = i * 1.7;
      let y = moteBase[j + 1] + ((t * 0.035 * (0.5 + (i % 5) * 0.2)) % 2.0);
      if (y > 2.05) y -= 1.95;
      motePos[j] = moteBase[j] + Math.sin(t * 0.21 + s) * 0.12;
      motePos[j + 1] = y;
      motePos[j + 2] = moteBase[j + 2] + Math.cos(t * 0.17 + s * 1.3) * 0.12;
    }
    motePosAttr.needsUpdate = true;
  }

  /* ── framing ── */
  const cam = { target: new THREE.Vector3(), dist: 6, close: 2, el: 0.9, az: 0.05, off: [0, 0] as [number, number], portrait: false, aperture: 60 };
  const rest = new THREE.Vector3();
  /** Canvas-space rectangle of an element (CSS px), unaffected by the Stack's scale. */
  function relRect(el: Element) {
    const r = el.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    const s = c.width / Math.max(1, canvas.clientWidth) || 1;
    return { left: (r.left - c.left) / s, right: (r.right - c.left) / s, top: (r.top - c.top) / s, bottom: (r.bottom - c.top) / s };
  }
  function placeCamera(target: THREE.Vector3, dist: number, el: number, az: number, roll = 0) {
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function layout() {
    const w = W(),
      h = Hh(),
      dpr = DPR();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    post.uniforms.uRes.value.set(w * dpr, h * dpr);
    post.uniforms.uMaxBlur.value = 9 * dpr;
    cam.aperture = (small() ? 45 : 60) * dpr;
    for (const m of [sparkMat, moteMat]) m.uniforms.uScale.value = h * dpr * 1.1;
    camera.aspect = w / h;
    const portrait = portraitMQ.matches || w / h < 1;
    cam.portrait = portrait;
    camera.fov = portrait ? 30 : 24;
    cam.el = portrait ? 1.0 : 0.86;
    cam.az = portrait ? 0.0 : 0.1;
    frame.rotation.y = portrait ? -0.08 : -0.13;
    frame.updateMatrixWorld();
    // stamp's parking spot: standing on the baize beside the letter, on the far side from the copy
    if (portrait) rest.set(PW / 2 + 0.2, 0, -0.25);
    else rest.set(PW / 2 + 0.31, 0, -0.1);
    // where the letter should land (canvas px); measured without the intro offsets
    const barB = o.headerH();
    const cr = relRect(o.copy);
    const gutter = Math.max(16, cr.left);
    let rect: { x0: number; x1: number; y0: number; y1: number };
    if (portrait) {
      rect = { x0: 16, x1: w - Math.max(58, w * 0.15), y0: barB + 44, y1: cr.top - 18 };
      o.host.style.setProperty("--fade", Math.round(cr.top - 70) + "px");
    } else {
      const footTop = o.foot ? relRect(o.foot).top : h;
      rect = { x0: cr.right + Math.max(30, w * 0.03), x1: w - gutter, y0: barB + 26, y1: Math.min(h - 36, footTop - 22) };
    }
    cam.target.set(0, 0, 0).applyMatrix4(frame.matrixWorld);
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // fit the letter, plus (on landscape) the parked stamp beside it
    const letterPts = [
      [-PW / 2, PH / 2],
      [PW / 2, PH / 2],
      [PW / 2, -PH / 2],
      [-PW / 2, -PH / 2],
    ].map(([x, y]) => new THREE.Vector3(x, PAPER_Y, -y).applyMatrix4(frame.matrixWorld));
    const stampPts: THREE.Vector3[] = [];
    if (!portrait)
      for (const [dx, dz] of [
        [STAMP_R + 0.04, 0],
        [0, -STAMP_R],
        [0, STAMP_R],
      ])
        for (const y of [0, STAMP_TOP]) stampPts.push(new THREE.Vector3(rest.x + dx, y, rest.z + dz).applyMatrix4(frame.matrixWorld));
    const v = new THREE.Vector3();
    const bbox = (pts: THREE.Vector3[]) => {
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (const p of pts) {
        v.copy(p).project(camera);
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
      }
      return { x0, x1, y0, y1 };
    };
    const tw = ((rect.x1 - rect.x0) / w) * 2,
      th = ((rect.y1 - rect.y0) / h) * 2;
    const fill = portrait ? 0.98 : 0.94;
    const fit = (pts: THREE.Vector3[]) => {
      let d = 6;
      for (let i = 0; i < 4; i++) {
        placeCamera(cam.target, d, cam.el, cam.az);
        const b = bbox(pts);
        d *= Math.max((b.x1 - b.x0) / (tw * fill), (b.y1 - b.y0) / (th * fill));
      }
      return d;
    };
    // the opening close-up is framed on the letter alone, as in the approved prototype
    cam.close = fit(letterPts) * (portrait ? 0.5 : 0.36);
    const all = [...letterPts, ...stampPts];
    const d = fit(all);
    placeCamera(cam.target, d, cam.el, cam.az);
    const b = bbox(all);
    const cx = (b.x0 + b.x1) / 2,
      cy = (b.y0 + b.y1) / 2;
    const tx = ((rect.x0 + rect.x1) / 2 / w) * 2 - 1,
      ty = 1 - ((rect.y0 + rect.y1) / 2 / h) * 2;
    cam.dist = d;
    cam.off = [-((tx - cx) / 2) * w, ((ty - cy) / 2) * h];
    dirty = true;
    if (RM) start();
  }

  /* ── input ── */
  const pointer = { nx: 0, ny: 0, moved: false, over: false, cx: 0, cy: 0 };
  const ray = new THREE.Raycaster();
  const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  function toFrame(cx: number, cy: number) {
    ndc.set((cx / W()) * 2 - 1, -(cy / Hh()) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(deskPlane, hit)) return null;
    return frame.worldToLocal(hit);
  }
  /** Pointer → canvas CSS px (handles the Stack's scale). */
  function local(e: { clientX: number; clientY: number }) {
    const c = canvas.getBoundingClientRect();
    const s = c.width / Math.max(1, canvas.clientWidth) || 1;
    return { x: (e.clientX - c.left) / s, y: (e.clientY - c.top) / s };
  }
  function overCopyBox(x: number, y: number) {
    const r = relRect(o.copy);
    return x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30;
  }
  const onMove = (e: PointerEvent) => {
    if (!visible) return;
    const p = local(e);
    pointer.nx = (p.x / W()) * 2 - 1;
    pointer.ny = (p.y / Hh()) * 2 - 1;
    pointer.moved = true;
    pointer.cx = p.x;
    pointer.cy = p.y;
    pointer.over = e.pointerType === "mouse" && e.target === canvas && !overCopyBox(p.x, p.y) && p.y > o.headerH();
  };
  const onLeave = () => {
    pointer.over = false;
  };
  const stampAt = (e: { clientX: number; clientY: number }) => {
    const l = local(e);
    if (l.y < o.headerH()) return;
    const p = toFrame(l.x, l.y);
    if (!p || Math.abs(p.x) > 3 || Math.abs(p.z) > 3) return;
    requestStamp(p.x, p.z);
    o.onStamp();
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return; // touch / pen stamp on click, so a scroll never stamps
    if (overCopyBox(local(e).x, local(e).y)) return;
    stampAt(e);
  };
  const onClick = (e: MouseEvent) => {
    if ((e as PointerEvent).pointerType === "mouse" || e.detail === 0) return;
    stampAt(e);
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  o.host.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("click", onClick);
  // device tilt (no permission prompt): only where the API needs none
  const tilt = { on: false, x: 0, y: 0 };
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null || !visible) return;
    tilt.on = true;
    tilt.x = clamp(e.gamma / 28, -1, 1);
    tilt.y = clamp((e.beta - 50) / 28, -1, 1);
  };
  const DOE = typeof DeviceOrientationEvent !== "undefined" ? (DeviceOrientationEvent as unknown as { requestPermission?: unknown }) : null;
  const useTilt = !RM && coarse && DOE && typeof DOE.requestPermission !== "function";
  if (useTilt) window.addEventListener("deviceorientation", onTilt);

  /* ── where seals may land, and where the stamp may hover ── */
  const sealClear = (x: number, y: number) => {
    const r = SEAL_R * 1.04;
    for (const z of TEXT_ZONES) {
      const dx = Math.max(z.x0 - x, 0, x - z.x1),
        dy = Math.max(z.y0 - y, 0, y - z.y1);
      if (dx * dx + dy * dy < r * r) return false;
    }
    // and never half over the ceremonial seal
    return Math.hypot(x - SEAL_LOCAL.x, y - SEAL_LOCAL.y) > SEAL_R * 1.9;
  };
  /** Nearest spot to (fx, fz) where a seal does not cover the letter's printing. */
  function clearSpot(fx: number, fz: number): [number, number] {
    if (sealClear(fx, -fz)) return [fx, fz];
    for (let r = 0.02; r < 1.4; r += 0.02)
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        const x = fx + Math.cos(a) * r,
          y = -fz + Math.sin(a) * r;
        if (sealClear(x, y)) return [x, -y];
      }
    return [fx, fz];
  }
  const pv = new THREE.Vector3();
  const textBox = { x0: 0, x1: 0, y0: 0, y1: 0 };
  function screenBox(points: [number, number, number][], out: { x0: number; x1: number; y0: number; y1: number }) {
    out.x0 = out.y0 = 1e9;
    out.x1 = out.y1 = -1e9;
    for (const [x, y, z] of points) {
      pv.set(x, y, z).applyMatrix4(frame.matrixWorld).project(camera);
      out.x0 = Math.min(out.x0, pv.x);
      out.x1 = Math.max(out.x1, pv.x);
      out.y0 = Math.min(out.y0, pv.y);
      out.y1 = Math.max(out.y1, pv.y);
    }
    return out;
  }
  const sBox = { x0: 0, x1: 0, y0: 0, y1: 0 };
  /** Would a stamp hovering at (x, z) hide any of the letter's printing on screen? */
  function coversPrint(x: number, z: number) {
    const R0 = STAMP_R + 0.05,
      y0 = surfaceY(x, z) + HOVER - 0.05,
      y1 = y0 + STAMP_TOP + 0.1;
    screenBox(
      [
        [x - R0, y0, z],
        [x + R0, y0, z],
        [x, y0, z - R0],
        [x, y0, z + R0],
        [x - R0, y1, z],
        [x + R0, y1, z],
      ],
      sBox,
    );
    const m = 0.01;
    return sBox.x0 < textBox.x1 + m && sBox.x1 > textBox.x0 - m && sBox.y0 < textBox.y1 + m && sBox.y1 > textBox.y0 - m;
  }
  /** The copy block (eyebrow, h1, lede, CTAs) + 24px, in NDC; refreshed once per frame. */
  const copyBox = { x0: 0, x1: 0, y0: 0, y1: 0 };
  function measureCopy() {
    const r = relRect(o.copy),
      pad = 24,
      w = W(),
      h = Hh();
    copyBox.x0 = ((r.left - pad) / w) * 2 - 1;
    copyBox.x1 = ((r.right + pad) / w) * 2 - 1;
    copyBox.y0 = 1 - ((r.bottom + pad) / h) * 2;
    copyBox.y1 = 1 - ((r.top - pad) / h) * 2;
  }
  /** Would a stamp hovering at (x, z) sit over the copy (+24px)? */
  function coversCopy(x: number, z: number) {
    coversPrint(x, z);
    // landscape: the copy's whole column is off-limits (no hovering above or below the text either)
    if (!cam.portrait) return sBox.x0 < copyBox.x1;
    return sBox.x0 < copyBox.x1 && sBox.x1 > copyBox.x0 && sBox.y0 < copyBox.y1 && sBox.y1 > copyBox.y0;
  }
  const blocked = (x: number, z: number) => coversPrint(x, z) || coversCopy(x, z);
  let asideSide = 0;
  /** Step the hover target sideways (along the letter's width) until the stamp clears the printing. */
  function stepAside(x: number, z: number): number {
    screenBox(
      [
        [PRINT_BLOCK.x0, PAPER_Y, -PRINT_BLOCK.y0],
        [PRINT_BLOCK.x1, PAPER_Y, -PRINT_BLOCK.y0],
        [PRINT_BLOCK.x0, PAPER_Y, -PRINT_BLOCK.y1],
        [PRINT_BLOCK.x1, PAPER_Y, -PRINT_BLOCK.y1],
      ],
      textBox,
    );
    if (!blocked(x, z)) {
      asideSide = 0;
      return x;
    }
    const find = (dir: number) => {
      for (let d = 0.04; d < 2.6; d += 0.04) if (!blocked(x + dir * d, z)) return d;
      return 9;
    };
    const dl = find(-1),
      dr = find(1);
    let side = dl < dr ? -1 : 1;
    if (asideSide && Math.abs(dl - dr) < 0.3) side = asideSide; // hysteresis: no flip-flopping in the middle
    asideSide = side;
    return x + side * (side < 0 ? dl : dr);
  }

  /* ── stamping choreography ── */
  const st = { pos: new THREE.Vector3(0.3, 2.0, 0.5), vel: new THREE.Vector3(), acc: new THREE.Vector3(), job: null as Job | null, queue: null as [number, number] | null, tiltX: 0, tiltZ: 0, spin: 0, park: 0 };
  const fx = { shake: 0, flutterT: -9, flutterK: 1, dentAmp: 0 };
  function requestStamp(x: number, z: number) {
    [x, z] = clearSpot(x, z);
    // the stamp must not hang over the copy while it presses: move the spot toward the letter
    if (!cam.portrait) {
      measureCopy();
      for (let i = 0; i < 60 && coversCopy(x, z); i++) x += 0.04;
      [x, z] = clearSpot(x, z);
    }
    if (RM) {
      const s = addSeal(x, z, { grow: 1, pressed: 1 });
      s.mesh.material.normalScale.set(1, 1);
      dirty = true;
      start();
      return;
    }
    if (st.job) {
      st.queue = [x, z];
      return;
    }
    startJob(x, z, false);
  }
  function startJob(x: number, z: number, intro: boolean) {
    const seal = addSeal(x, z, { grow: intro ? 1 : 0, rot: intro ? 0.04 : undefined });
    // A approach, U anticipation (a small lift), D drop, P press, H hold, L lift away
    const J = intro ? { A: 0.55, U: 0.16, D: 0.12, P: 0.22, H: 0.16, L: 0.7 } : { A: 0.34, U: 0.12, D: 0.1, P: 0.17, H: 0.1, L: 0.45 };
    st.job = { x, z, t0: clock.t, seal, intro, J, from: st.pos.clone(), hit: false };
  }
  function impact(job: Job) {
    const { seal, intro } = job;
    const k = intro ? 1 : 0.65;
    fx.shake = k;
    fx.flutterT = clock.t;
    fx.flutterK = k;
    paperU.uDent.value.set(job.x, -job.z, 0);
    fx.dentAmp = seal.onPaper ? 0.006 : 0;
    if (seal.onPaper) paperU.uWave.value.set(job.x, -job.z, 0, 0.007 * k + 0.002);
    seal.hitAt = clock.t;
    burst(job.x, surfaceY(job.x, job.z), job.z, intro ? 1.15 : 0.8);
  }
  const prevVel = new THREE.Vector3();
  const prevPos = new THREE.Vector3();
  function stepStamp(dt: number): void {
    const job = st.job;
    prevVel.copy(st.vel);
    if (job) {
      const { J, seal } = job,
        t = clock.t - job.t0,
        base = surfaceY(job.x, job.z) + seal.y0;
      const contact = base + DOME_H * 0.92,
        pressedY = base + PLATEAU + 0.004,
        hoverY = base + HOVER;
      const tA = J.A,
        tU = tA + J.U,
        tD = tU + J.D,
        tP = tD + J.P,
        tH = tP + J.H,
        tL = tH + J.L;
      let y: number,
        x = job.x,
        z = job.z;
      if (t < tA) {
        const k = t / tA;
        if (job.intro) {
          const e = easeOut(k);
          x = lerp(job.from.x, job.x, e);
          z = lerp(job.from.z, job.z, e);
          y = lerp(job.from.y, hoverY, e);
        } else {
          const e = easeInOut(k);
          x = lerp(job.from.x, job.x, e);
          z = lerp(job.from.z, job.z, e);
          y = lerp(job.from.y, hoverY, e) + Math.sin(k * Math.PI) * 0.12;
          seal.grow = easeOut(clamp(k * 1.2));
        }
      } else if (t < tU) {
        y = hoverY + Math.sin(((t - tA) / J.U) * Math.PI * 0.5) * 0.09;
        seal.grow = 1;
      } else if (t < tD) {
        const k = (t - tU) / J.D;
        y = lerp(hoverY + 0.09, contact, k * k);
      } else if (t < tP) {
        if (!job.hit) {
          job.hit = true;
          impact(job);
        }
        const k = (t - tD) / J.P;
        y = lerp(contact, pressedY, easeOut(k));
        seal.press = Math.min(1 + 0.06 * Math.sin(Math.min(1, k * 1.1) * Math.PI), easeOut(k) * 1.06);
      } else if (t < tH) {
        y = pressedY;
        seal.press = lerp(seal.press, 1, 0.5);
      } else if (t < tL) {
        seal.press = 1;
        const k = (t - tH) / J.L;
        const e = easeInOut(k);
        y = lerp(pressedY, hoverY + (job.intro ? -0.06 : 0.05), e) + Math.sin(k * Math.PI) * 0.06;
        if (job.intro) {
          // drift toward its parking spot, away from the copy
          x = lerp(job.x, lerp(job.x, rest.x, 0.6), e * e);
          z = lerp(job.z, lerp(job.z, rest.z, 0.6), e * e);
        }
      } else {
        seal.press = 1;
        st.job = null;
        if (st.queue) {
          const [qx, qz] = st.queue;
          st.queue = null;
          startJob(qx, qz, false);
        }
        return stepStamp(0);
      }
      if (t >= tH) fx.dentAmp *= Math.pow(0.02, dt);
      prevPos.copy(st.pos);
      st.pos.set(x, y, z);
      if (dt > 0) st.vel.copy(st.pos).sub(prevPos).divideScalar(dt);
      const upright = t > tA - 0.05 && t < tH + 0.12 ? 1 : 0;
      const kk = 1 - Math.pow(0.0005, dt);
      st.tiltX = lerp(st.tiltX, upright ? 0 : clamp(st.vel.z * 0.16, -0.3, 0.3), kk);
      st.tiltZ = lerp(st.tiltZ, upright ? 0 : clamp(-st.vel.x * 0.16, -0.3, 0.3), kk);
    } else if (dt > 0) {
      // idle: a spring follows the pointer (stepping aside from the printing) or goes home beside the letter
      let tx = rest.x,
        tz = rest.z,
        hovering = false;
      if (pointer.over && !RM) {
        const p = toFrame(pointer.cx, pointer.cy);
        if (p && Math.abs(p.x) < 3 && Math.abs(p.z) < 3) {
          tz = p.z - 0.1;
          measureCopy();
          const ax = p.x + 0.2;
          // over or near the copy: go home beside the letter instead of following
          if (!coversCopy(ax, tz)) {
            tx = stepAside(ax, tz);
            hovering = true;
          } else tz = rest.z;
        }
      }
      if (RM) {
        st.pos.set(rest.x, 0.0005, rest.z);
        st.park = 1;
      }
      const far = Math.hypot(st.pos.x - tx, st.pos.z - tz);
      st.park = lerp(st.park, hovering || far > 0.06 ? 0 : 1, 1 - Math.pow(0.15, dt));
      const ty = surfaceY(tx, tz) + lerp(HOVER + 0.08 + Math.sin(clock.t * 1.3) * 0.022, 0.0005, st.park);
      const K = 48,
        C = 2 * Math.sqrt(K) * (hovering ? 0.62 : 0.95);
      const n = Math.max(1, Math.ceil(dt / 0.008)),
        h = dt / n;
      for (let i = 0; i < n; i++) {
        st.acc.set(K * (tx - st.pos.x) - C * st.vel.x, 70 * (ty - st.pos.y) - 2 * Math.sqrt(70) * 0.9 * st.vel.y, K * (tz - st.pos.z) - C * st.vel.z);
        st.vel.addScaledVector(st.acc, h);
        st.pos.addScaledVector(st.vel, h);
      }
      if (st.pos.y < surfaceY(st.pos.x, st.pos.z)) st.pos.y = surfaceY(st.pos.x, st.pos.z);
      const sway = 1 - st.park;
      const ax = (st.vel.x - prevVel.x) / dt,
        az = (st.vel.z - prevVel.z) / dt;
      const kk = 1 - Math.pow(0.004, dt);
      st.tiltX = lerp(st.tiltX, (clamp(st.vel.z * 0.2 + az * 0.012, -0.45, 0.45) + Math.sin(clock.t * 0.9) * 0.03) * sway, kk);
      st.tiltZ = lerp(st.tiltZ, (clamp(-st.vel.x * 0.2 - ax * 0.012, -0.45, 0.45) + Math.cos(clock.t * 0.7) * 0.03) * sway, kk);
    }
    st.spin += dt * 0.15 * (1 - st.park);
    stamp.position.copy(st.pos);
    stamp.rotation.set(st.tiltX, st.spin, st.tiltZ, "XZY");
    const sy = surfaceY(st.pos.x, st.pos.z);
    const hgt = Math.max(0, st.pos.y - sy);
    const bs = 0.36 + hgt * 0.6;
    blob.scale.set(bs, bs, 1);
    blob.position.set(st.pos.x, sy + 0.0015, st.pos.z);
    blobMat.opacity = clamp(0.5 - hgt * 1.4, 0, 0.5);
  }

  function stepSeals(dt: number) {
    const flAge = clock.t - fx.flutterT;
    const flutter = flAge >= 0 && flAge < 2 ? Math.exp(-5.5 * flAge) * Math.sin(flAge * 30) * fx.flutterK : 0;
    paperU.uFlutter.value = flutter;
    paperU.uDent.value.z = fx.dentAmp;
    paperU.uWave.value.z = Math.min(9, paperU.uWave.value.z + dt);
    for (let i = seals.length - 1; i >= 0; i--) {
      const s = seals[i],
        m = s.mesh,
        mat = m.material,
        u = mat.userData.u as { uSweep: { value: number }; uHeat: { value: number }; uMolten: { value: number } };
      if (m.morphTargetInfluences) m.morphTargetInfluences[0] = s.press;
      const g = s.grow;
      // molten drop: a slow, heavy settle rather than a jelly wobble
      const wob = s.press < 0.02 ? 1 + Math.sin(clock.t * 7 + i) * 0.015 * g : 1;
      m.scale.set(g, lerp(0.2, 1, g) * wob, g);
      const pk = clamp(s.press);
      mat.normalScale.setScalar(pk * pk);
      const age = clock.t - s.hitAt;
      // molten wax is satin and deep; once pressed it cools to the glossy seal of the prototype
      const molten = 1 - smooth(0.0, 0.9, s.press);
      u.uMolten.value = molten;
      mat.roughness = lerp(0.32, 0.5, molten);
      mat.clearcoat = lerp(1, 0.22, molten);
      mat.clearcoatRoughness = molten > 0.01 ? lerp(lerp(0.02, 0.08, clamp(age / 8)), 0.32, molten) : lerp(0.02, 0.08, clamp(age / 8));
      mat.envMapIntensity = lerp(1.2, 0.6, molten);
      mat.sheen = lerp(0.3, 0.12, molten);
      u.uHeat.value = age >= 0 ? Math.exp(-age * 1.6) * 0.9 : 0;
      u.uSweep.value = age > 0.35 && age < 2.2 ? lerp(-1.6, 1.6, easeInOut(clamp((age - 0.35) / 1.3))) : -9;
      const dd = Math.hypot(s.fx - paperU.uDent.value.x, -s.fz - paperU.uDent.value.y);
      m.position.y = (s.onPaper ? PAPER_Y + paperDispJS(s.fx, -s.fz, flutter) - fx.dentAmp * Math.exp((-dd * dd) / 0.03) : 0) + s.y0;
      if (s.dying) {
        s.fade += dt / 0.9;
        mat.opacity = 1 - clamp(s.fade);
        m.scale.multiplyScalar(1 - 0.15 * clamp(s.fade));
        if (s.fade >= 1) {
          frame.remove(m);
          mat.dispose();
          seals.splice(i, 1);
        }
      }
    }
  }

  /* ── light & camera ── */
  const light = { x: -0.2, y: -0.3 };
  const camOrbit = { x: 0, y: 0 };
  let introT0: number | null = null;
  const tmpV = new THREE.Vector3();
  const flicker = (t: number) => 1 + 0.035 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.02 * Math.sin(t * 17.9 + Math.sin(t * 2.3) * 2) + 0.012 * Math.sin(t * 31.7);
  function stepLight(dt: number) {
    let tx: number, ty: number;
    if (RM) {
      tx = -0.2;
      ty = -0.3;
    } else if (tilt.on) {
      tx = tilt.x;
      ty = tilt.y;
    } else if (pointer.moved && !coarse) {
      tx = pointer.nx;
      ty = pointer.ny;
    } else {
      tx = Math.sin(clock.t * 0.33) * 0.85;
      ty = Math.sin(clock.t * 0.21 + 1) * 0.5 - 0.1;
    }
    const k = RM ? 1 : 1 - Math.pow(0.06, dt);
    light.x = lerp(light.x, tx, k);
    light.y = lerp(light.y, ty, k);
    const c = cam.target;
    key.position.set(c.x - 2.4 + light.x * 3.4, 5.2, c.z - 0.6 + light.y * 2.6);
    key.target.position.set(c.x + light.x * 0.25, 0, c.z + light.y * 0.2);
    key.target.updateMatrixWorld();
    scene.environmentRotation.set(light.y * 0.12, -0.6 + light.x * 0.9, 0);
    moteMat.uniforms.uLightPos.value.copy(key.position);
    moteMat.uniforms.uLightDir.value.copy(key.target.position).sub(key.position).normalize();
    moteMat.uniforms.uCone.value = Math.cos(key.angle * 0.85);
    const ko = RM ? 1 : 1 - Math.pow(0.08, dt);
    const follow = pointer.moved && !coarse && !RM;
    camOrbit.x = lerp(camOrbit.x, (follow ? pointer.nx : light.x * 0.5) * 0.035, ko);
    camOrbit.y = lerp(camOrbit.y, (follow ? pointer.ny : light.y * 0.5) * 0.025, ko);
  }
  const shot = { target: new THREE.Vector3(), focus: new THREE.Vector3() };
  const lift = new THREE.Vector3(0, 0.1, 0);
  const stampTopLocal = new THREE.Vector3(0, 0.12, 0);
  const n2 = (f: number, of: number) => Math.sin(clock.t * f + of) * Math.sin(clock.t * f * 1.37 + of * 2.1);
  function stepCamera(dt: number) {
    const it = introT0 == null ? 9 : clock.t - introT0;
    // cinematic open: tight and low on the stamp and molten wax, then a slow dolly out to the full composition
    const m = RM ? 1 : easeInOut(clamp((it - 0.95) / 1.45));
    const sealW = seals[0] ? seals[0].mesh.getWorldPosition(tmpV) : tmpV.copy(cam.target);
    shot.target.copy(sealW).add(lift).lerp(cam.target, m);
    const dist = lerp(cam.close * (1 - 0.06 * clamp(it / 0.95)), cam.dist, m);
    const el = lerp(cam.el - 0.2, cam.el, m),
      az = lerp(cam.az + 0.32, cam.az, m);
    const sh = fx.shake;
    const sc = 1 + (1 - m) * 1.5;
    placeCamera(shot.target, dist + sh * n2(53, 1) * 0.012 * sc, el - camOrbit.y + sh * n2(47, 2) * 0.005 * sc, az + camOrbit.x + sh * n2(61, 3) * 0.005 * sc, sh * n2(41, 4) * 0.005 * sc);
    fx.shake *= Math.pow(0.004, dt);
    const w = W(),
      h = Hh();
    camera.setViewOffset(w, h, cam.off[0] * m, cam.off[1] * m, w, h);
    camera.updateProjectionMatrix();
    // rack focus: brass handle → wax → letter
    const stampTop = stamp.localToWorld(stampTopLocal.set(0, 0.12, 0));
    const rack = RM ? 1 : smooth(0.5, 0.85, it);
    shot.focus.copy(stampTop).lerp(sealW, rack);
    const fz = -shot.focus.applyMatrix4(camera.matrixWorldInverse).z;
    post.uniforms.uFocus.value = fz;
    const ap = cam.aperture * lerp(2.6, 1, m);
    post.uniforms.uAperture.value = ap;
    for (const mm of [sparkMat, moteMat]) mm.uniforms.uAperture.value = ap;
  }

  /* ── copy intro (driven by the same clock, so it stays in sync) ── */
  let copyDone = RM;
  function stepCopy(it: number) {
    if (copyDone) return;
    let all = true;
    for (const s of o.steps) {
      const p = clamp((it - s.t) / s.d);
      if (p < 1) all = false;
      const e = expoOut(p);
      if (s.kind === "mask") s.el.style.translate = `0 ${((1 - e) * 170).toFixed(2)}%`;
      else {
        s.el.style.opacity = clamp(p * 1.6).toFixed(3);
        if (s.kind === "rise") s.el.style.translate = `0 ${((1 - e) * 16).toFixed(2)}px`;
      }
    }
    const sp = clamp((it - 2.5) / 1.05);
    o.sweepEl?.style.setProperty("--sweep", (100 - easeInOut(sp) * 100).toFixed(2) + "%");
    if (all && sp >= 1) {
      copyDone = true;
      o.onCopyDone();
    }
  }

  /* ── loop ── */
  function intro() {
    introT0 = clock.t;
    if (RM) {
      const s = addSeal(0, -SEAL_LOCAL.y, { grow: 1, pressed: 1, rot: 0.04 });
      s.mesh.material.normalScale.set(1, 1);
      paperU.uReveal.value = 1.05;
      st.pos.set(rest.x, 0.0005, rest.z);
      st.park = 1;
    } else {
      st.pos.set(0.12, 1.55, -SEAL_LOCAL.y - 0.12);
      startJob(0, -SEAL_LOCAL.y, true);
    }
  }
  const frameTimes: number[] = [];
  let frameCount = 0;
  let raf = 0,
    started = false,
    shimmerAt = 3.25,
    visible = true,
    holdAt: number | null = null;
  if (process.env.NODE_ENV !== "production") {
    window.__seal = {
      get holdAt() {
        return holdAt;
      },
      set holdAt(v: number | null) {
        holdAt = v;
      },
      frameTimes,
      get frames() {
        return frameCount;
      },
      get t() {
        return clock.t - (introT0 ?? 0);
      },
      get started() {
        return started;
      },
      seals: () => seals.filter((s) => !s.dying).length,
      stampBox: (client = false) => {
        // silhouette of the stamp: rings round the die, handle and finial, projected to px
        let x0 = 1e9,
          x1 = -1e9,
          y0 = 1e9,
          y1 = -1e9;
        const v = new THREE.Vector3();
        for (const [r, h] of [[0.181, 0], [0.181, 0.08], [0.12, 0.19], [0.127, 0.68], [0.07, 0.86], [0.02, 0.92]])
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            v.set(Math.cos(a) * r, h, Math.sin(a) * r);
            stamp.localToWorld(v).project(camera);
            const px = (v.x * 0.5 + 0.5) * W(),
              py = (0.5 - v.y * 0.5) * Hh();
            x0 = Math.min(x0, px);
            x1 = Math.max(x1, px);
            y0 = Math.min(y0, py);
            y1 = Math.max(y1, py);
          }
        if (!client) return { x0, x1, y0, y1, s: 1 };
        const c = canvas.getBoundingClientRect();
        const sc = c.width / Math.max(1, canvas.clientWidth) || 1;
        return { x0: c.left + x0 * sc, x1: c.left + x1 * sc, y0: c.top + y0 * sc, y1: c.top + y1 * sc, s: sc };
      },
      stampPx: () => {
        const v = stamp.localToWorld(new THREE.Vector3(0, 0.5, 0)).project(camera);
        return [{ x: (v.x * 0.5 + 0.5) * W(), y: (0.5 - v.y * 0.5) * Hh() }];
      },
    };
  }
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const dtRaw = (now - clock.last) / 1000;
    clock.last = now;
    frameTimes.push(dtRaw * 1000);
    frameCount++;
    if (frameTimes.length > 600) frameTimes.shift();
    let dt = clamp(dtRaw, 0, 1 / 20);
    // test hook: freeze the scene clock at a given intro time so frame captures are exact
    if (holdAt != null && started && introT0 != null && clock.t - introT0 + dt > holdAt) dt = Math.max(0, holdAt - (clock.t - introT0));
    if (RM) {
      // a finished still: render only when something changed
      if (!started) {
        started = true;
        intro();
        stepAll(0, 9);
        o.onReady();
      }
      if (dirty) {
        dirty = false;
        stepAll(0, 9);
        render();
      }
      stop();
      return;
    }
    clock.t += dt;
    if (!started) {
      started = true;
      intro();
      o.onReady();
    }
    const it = clock.t - (introT0 ?? 0);
    post.uniforms.uFade.value = smooth(0, 0.4, it);
    key.intensity = KEY_I * lerp(0.45, 1, smooth(0.0, 0.8, it)) * flicker(clock.t);
    paperU.uReveal.value = lerp(0, 1.05, easeInOut(clamp((it - 1.25) / 1.95)));
    if (it > shimmerAt + 1.6) shimmerAt += 9;
    paperU.uShimmer.value = lerp(-0.3, 1.9, clamp((it - shimmerAt) / 1.4));
    stepAll(dt, it);
    render();
  }
  function stepAll(dt: number, it: number) {
    if (RM) {
      post.uniforms.uFade.value = 1;
      key.intensity = KEY_I;
      paperU.uShimmer.value = -2;
    }
    stepLight(dt);
    stepStamp(RM ? 0.016 : dt);
    stepSeals(dt);
    stepSparks(dt);
    stepMotes(RM ? 4 : clock.t);
    stepCamera(dt);
    stepCopy(it);
  }
  function render() {
    post.uniforms.uTime.value = clock.t;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }
  function start() {
    if (raf || disposed || !goSignal) return;
    clock.last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ── pause when covered, off-screen or hidden ── */
  let inView = true,
    covered = false;
  const chapter = o.host.closest(".c-chapter");
  const next = chapter?.nextElementSibling as HTMLElement | null;
  const sync = () => {
    visible = inView && !covered && !document.hidden;
    if (visible) start();
    else stop();
  };
  const io = new IntersectionObserver((es) => {
    inView = es[es.length - 1].isIntersecting;
    sync();
  });
  io.observe(o.host);
  let scrollRaf = 0;
  const onScroll = () => {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      // the next stacked chapter has slid fully over the hero
      const c = !!next && next.getBoundingClientRect().top <= 0.5;
      if (c !== covered) {
        covered = c;
        sync();
      }
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", sync);
  let roRaf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(roRaf);
    roRaf = requestAnimationFrame(() => {
      layout();
    });
  });
  ro.observe(o.host);
  ro.observe(o.copy);
  const onLost = (e: Event) => {
    e.preventDefault();
    stop();
    o.onFail();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  layout();
  renderer.compile(scene, camera);
  onScroll();

  function disposedEarly() {
    if (!o.signal.aborted) return false;
    disposed = true;
    for (const d of bin) d.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    return true;
  }

  return {
    go() {
      goSignal = true;
      sync();
    },
    skipCopy() {
      copyDone = true;
    },
    dispose() {
      disposed = true;
      stop();
      cancelAnimationFrame(scrollRaf);
      cancelAnimationFrame(roRaf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      o.host.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("webglcontextlost", onLost);
      if (useTilt) window.removeEventListener("deviceorientation", onTilt);
      for (const s of seals) s.mesh.material.dispose();
      for (const d of bin) d.dispose();
      renderer.renderLists.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      if (process.env.NODE_ENV !== "production") delete window.__seal;
    },
  };
}
