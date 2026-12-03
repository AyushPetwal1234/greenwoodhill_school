import { GREEN, INK, ORANGE, PH, PW, TEX_H, TEX_W, type Spread } from "./config";

export type Fonts = { display: string; ui: string };

export function getFonts(): Fonts {
  const cs = getComputedStyle(document.querySelector(".dir-e") ?? document.body);
  const d = cs.getPropertyValue("--font-fraunces").trim();
  const u = cs.getPropertyValue("--font-jakarta").trim();
  return { display: d || "Georgia, serif", ui: u || "system-ui, sans-serif" };
}

/** Make sure the exact faces the pages use are loaded before drawing (document.fonts.ready alone skips unused weights). */
export async function loadFonts(f: Fonts) {
  if (!document.fonts) return;
  await Promise.all([`600 80px ${f.display}`, `italic 400 40px ${f.display}`, `700 24px ${f.ui}`, `800 40px ${f.ui}`, `700 40px ${f.display}`].map((q) => document.fonts.load(q).catch(() => [])));
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

/** Seeded random so the paper looks the same every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A tileable grain used as the bump map of every sheet of paper. */
export function grainCanvas(size = 256) {
  const c = canvas(size, size);
  const x = c.getContext("2d")!;
  const r = rng(7);
  x.fillStyle = "#808080";
  x.fillRect(0, 0, size, size);
  const id = x.getImageData(0, 0, size, size);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 70;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
    id.data[i + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  x.globalAlpha = 0.22;
  x.lineWidth = 1;
  for (let i = 0; i < 380; i++) {
    const px = r() * size;
    const py = r() * size;
    const a = r() * Math.PI;
    const l = 6 + r() * 16;
    x.strokeStyle = r() > 0.5 ? "#fff" : "#000";
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
    // wrap around so it tiles
    x.moveTo(px - size, py);
    x.lineTo(px - size + Math.cos(a) * l, py + Math.sin(a) * l);
    x.moveTo(px, py - size);
    x.lineTo(px + Math.cos(a) * l, py - size + Math.sin(a) * l);
    x.stroke();
  }
  return c;
}

function paperBase(x: CanvasRenderingContext2D, spineRight: boolean, seed: number) {
  const W = TEX_W;
  const H = TEX_H;
  x.fillStyle = "#f7f2e6";
  x.fillRect(0, 0, W, H);
  const r = rng(seed);
  for (let i = 0; i < 1400; i++) {
    x.globalAlpha = 0.05 + r() * 0.07;
    x.strokeStyle = r() > 0.5 ? "#c9b98f" : "#fffdf5";
    x.lineWidth = 0.6 + r();
    const px = r() * W;
    const py = r() * H;
    const a = r() * Math.PI;
    const l = 4 + r() * 14;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  x.globalAlpha = 1;
  // soft shade down into the gutter, light at the outer edge
  const g = x.createLinearGradient(spineRight ? W : 0, 0, spineRight ? W * 0.72 : W * 0.28, 0);
  g.addColorStop(0, "rgba(70,50,20,0.30)");
  g.addColorStop(1, "rgba(70,50,20,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  const e = x.createLinearGradient(spineRight ? 0 : W, 0, spineRight ? 24 : W - 24, 0);
  e.addColorStop(0, "rgba(90,70,40,0.12)");
  e.addColorStop(1, "rgba(90,70,40,0)");
  x.fillStyle = e;
  x.fillRect(0, 0, W, H);
}

function ground(x: CanvasRenderingContext2D, sp: Spread, spineRight: boolean) {
  const W = TEX_W;
  const H = TEX_H;
  const y0 = H * 0.55;
  x.save();
  x.beginPath();
  x.moveTo(0, y0 + 14);
  for (let i = 0; i <= 8; i++) x.quadraticCurveTo(W * (i / 8 + 0.0625), y0 + (i % 2 ? 22 : -2), W * ((i + 1) / 8), y0 + 14);
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.closePath();
  x.fillStyle = sp.ground;
  x.fill();
  x.globalAlpha = 0.5;
  x.strokeStyle = "#ffffff";
  x.lineWidth = 3;
  x.setLineDash([2, 9]);
  x.lineCap = "round";
  x.stroke();
  x.restore();
  // soft gutter shade over the ground too
  const g = x.createLinearGradient(spineRight ? W : 0, 0, spineRight ? W * 0.75 : W * 0.25, 0);
  g.addColorStop(0, "rgba(60,40,10,0.22)");
  g.addColorStop(1, "rgba(60,40,10,0)");
  x.fillStyle = g;
  x.fillRect(0, y0, W, H - y0);
}

function folio(x: CanvasRenderingContext2D, f: Fonts, n: number, spineRight: boolean) {
  x.fillStyle = "rgba(58,58,58,0.55)";
  x.font = `600 22px ${f.ui}`;
  x.textAlign = spineRight ? "left" : "right";
  x.fillText(`${n} / 6  ·  Greenwood Hills School`, spineRight ? 44 : TEX_W - 44, TEX_H - 36);
}

/** Letterpress: pressed-in ink with a light edge below and shade above. */
function press(x: CanvasRenderingContext2D, text: string, px: number, py: number, color: string) {
  x.fillStyle = "rgba(255,255,255,0.9)";
  x.fillText(text, px + 1.5, py + 2);
  x.fillStyle = "rgba(0,0,0,0.28)";
  x.fillText(text, px - 1, py - 1.2);
  x.fillStyle = color;
  x.globalAlpha = 0.92;
  x.fillText(text, px, py);
  x.globalAlpha = 1;
}

function wrap(x: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (x.measureText(t).width > maxW && line) {
      out.push(line);
      line = w;
    } else line = t;
  }
  if (line) out.push(line);
  return out;
}

/** Where the moving photograph sits on a page, in texture pixels. */
export const WIN = { x: 52, y: 56, w: 664, h: 374 };

function filmPage(x: CanvasRenderingContext2D, f: Fonts, sp: Spread, still: HTMLImageElement | null, spineRight: boolean) {
  const { x: wx, y: wy, w, h } = WIN;
  // mat with a printed border and a soft drop shadow
  x.save();
  x.shadowColor = "rgba(40,30,10,0.35)";
  x.shadowBlur = 22;
  x.shadowOffsetY = 8;
  x.fillStyle = "#fffdf7";
  x.fillRect(wx - 22, wy - 22, w + 44, h + 78);
  x.restore();
  x.strokeStyle = "rgba(0,112,70,0.35)";
  x.lineWidth = 2;
  x.strokeRect(wx - 12, wy - 12, w + 24, h + 24);
  if (still) {
    const ir = still.width / still.height;
    const wr = w / h;
    let sw = still.width;
    let sh = still.height;
    let sx = 0;
    let sy = 0;
    if (ir > wr) {
      sw = still.height * wr;
      sx = (still.width - sw) / 2;
    } else {
      sh = still.width / wr;
      sy = (still.height - sh) / 2;
    }
    x.drawImage(still, sx, sy, sw, sh, wx, wy, w, h);
  } else {
    x.fillStyle = "#cdd9cf";
    x.fillRect(wx, wy, w, h);
  }
  // photo corners
  for (const [cx, cy, sx, sy] of [[wx, wy, 1, 1], [wx + w, wy, -1, 1], [wx, wy + h, 1, -1], [wx + w, wy + h, -1, -1]] as const) {
    x.fillStyle = sp.color;
    x.beginPath();
    x.moveTo(cx - sx * 14, cy - sy * 14);
    x.lineTo(cx + sx * 62, cy - sy * 14);
    x.lineTo(cx - sx * 14, cy + sy * 62);
    x.closePath();
    x.fill();
    x.strokeStyle = "rgba(255,255,255,0.35)";
    x.lineWidth = 2;
    x.stroke();
  }
  x.fillStyle = "rgba(58,58,58,0.7)";
  x.font = `italic 500 26px ${f.display}`;
  x.textAlign = "left";
  x.fillText("A moving photograph", wx - 4, wy + h + 40);
  x.textAlign = "right";
  x.font = `700 17px ${f.ui}`;
  x.fillStyle = ORANGE;
  x.fillText("FROM THE SCHOOL FILM", wx + w + 4, wy + h + 38);
  void spineRight;
}

function captionPage(x: CanvasRenderingContext2D, f: Fonts, sp: Spread, n: number) {
  x.textAlign = "left";
  x.font = `700 24px ${f.ui}`;
  x.fillStyle = ORANGE;
  press(x, `${String(n).padStart(2, "0")}  ·  ${sp.tab.toUpperCase()}`, 70, 120, ORANGE);
  let fs = 112;
  do {
    x.font = `600 ${fs}px ${f.display}`;
    fs -= 4;
  } while (x.measureText(sp.caption.head).width > TEX_W - 130 && fs > 60);
  press(x, sp.caption.head, 66, 100 + 118, GREEN);
  const yy = 100 + 118 + 10;
  x.fillStyle = "rgba(253,76,14,0.9)";
  x.fillRect(70, yy + 24, 90, 5);
  x.font = `italic 400 42px ${f.display}`;
  const body = wrap(x, sp.caption.body, TEX_W - 130);
  body.forEach((l, i) => press(x, l, 70, yy + 100 + i * 54, INK));
}

export type PageSpec = { sp: Spread; n: number; film: boolean; spineRight: boolean };

export function paintPage(spec: PageSpec, f: Fonts, still: HTMLImageElement | null, k = 1): HTMLCanvasElement {
  const c = canvas(Math.round(TEX_W * k), Math.round(TEX_H * k));
  const x = c.getContext("2d")!;
  x.scale(k, k);
  paperBase(x, spec.spineRight, 11 + spec.n * 17 + (spec.film ? 3 : 0));
  ground(x, spec.sp, spec.spineRight);
  if (spec.film) filmPage(x, f, spec.sp, still, spec.spineRight);
  else captionPage(x, f, spec.sp, spec.n);
  folio(x, f, spec.n, spec.spineRight);
  return c;
}

/** The book's cloth cover: brand green, foil crest and wordmark (GREENWOOD / HILLS SCHOOL / DEHRADUN) pressed in. Aspect matches the board. */
export async function paintCover(f: Fonts, k = 1): Promise<HTMLCanvasElement> {
  const W = 1024;
  const H = Math.round((W * (PH + 0.1)) / (PW + 0.05));
  const c = canvas(Math.round(W * k), Math.round(H * k));
  const x = c.getContext("2d")!;
  x.scale(k, k);
  x.fillStyle = "#0a7a4c";
  x.fillRect(0, 0, W, H);
  const r = rng(3);
  // woven cloth
  for (let i = 0; i < H; i += 3) {
    x.fillStyle = `rgba(0,0,0,${0.05 + (i % 6 === 0 ? 0.04 : 0)})`;
    x.fillRect(0, i, W, 1);
  }
  for (let i = 0; i < W; i += 3) {
    x.fillStyle = `rgba(255,255,255,${0.03 + (i % 6 === 0 ? 0.03 : 0)})`;
    x.fillRect(i, 0, 1, H);
  }
  for (let i = 0; i < 9000; i++) {
    x.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    x.fillRect(r() * W, r() * H, 1 + r() * 2, 1);
  }
  const vg = x.createRadialGradient(W * 0.5, H * 0.45, W * 0.2, W * 0.5, H * 0.5, H * 0.75);
  vg.addColorStop(0, "rgba(255,255,255,0.06)");
  vg.addColorStop(1, "rgba(0,0,0,0.25)");
  x.fillStyle = vg;
  x.fillRect(0, 0, W, H);

  const mark = await loadImage("/brand/v2/mark-mono.svg");
  const foil = (draw: (cx: CanvasRenderingContext2D) => void) => {
    // deboss: dark edge up-left, light edge down-right, then the foil colour with a sheen
    const t = canvas(W * k, H * k);
    const tx = t.getContext("2d")!;
    tx.scale(k, k);
    draw(tx);
    const tint = (col: string) => {
      const u = canvas(W * k, H * k);
      const ux = u.getContext("2d")!;
      ux.drawImage(t, 0, 0);
      ux.globalCompositeOperation = "source-in";
      ux.fillStyle = col;
      ux.fillRect(0, 0, W * k, H * k);
      return u;
    };
    x.drawImage(tint("rgba(0,30,15,0.7)"), -3, -3, W, H);
    x.drawImage(tint("rgba(255,255,255,0.35)"), 3, 3, W, H);
    const fg = tint("#000");
    const fx = fg.getContext("2d")!;
    fx.globalCompositeOperation = "source-in";
    const gr = fx.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, "#f6e7b6");
    gr.addColorStop(0.45, "#e4c77a");
    gr.addColorStop(0.7, "#f8eac0");
    gr.addColorStop(1, "#d9b765");
    fx.setTransform(k, 0, 0, k, 0, 0);
    fx.fillStyle = gr;
    fx.fillRect(0, 0, W, H);
    x.drawImage(fg, 0, 0, W, H);
  };
  const mw = W * 0.5;
  const mh = (mw * 177) / 161;
  const mx = (W - mw) / 2;
  const my = H * 0.17;
  foil((t) => {
    if (mark) t.drawImage(mark, mx, my, mw, mh);
    // frame
    t.lineWidth = 5;
    t.strokeStyle = "#000";
    t.strokeRect(46, 46, W - 92, H - 92);
    t.lineWidth = 2;
    t.strokeRect(62, 62, W - 124, H - 124);
    t.fillStyle = "#000";
    t.textAlign = "center";
    // the two wordmark lines share one size, shrunk if needed to sit inside the inner frame with a margin
    const lines = ["GREENWOOD", "HILLS SCHOOL"];
    let fs = 76;
    do {
      t.font = `600 ${fs}px ${f.display}`;
      fs -= 2;
    } while (Math.max(...lines.map((l) => t.measureText(l).width)) > W - 220 && fs > 40);
    t.fillText(lines[0], W / 2, my + mh + 150);
    t.fillText(lines[1], W / 2, my + mh + 238);
    t.font = `700 28px ${f.ui}`;
    (t as unknown as { letterSpacing: string }).letterSpacing = "10px";
    t.fillText("DEHRADUN", W / 2, my + mh + 296);
    t.font = `italic 500 34px ${f.display}`;
    (t as unknown as { letterSpacing: string }).letterSpacing = "1px";
    t.fillText("a book of our school", W / 2, H - 120);
  });
  // spine side (left edge of the cover) darker, as bound cloth
  const sg = x.createLinearGradient(0, 0, 70, 0);
  sg.addColorStop(0, "rgba(0,0,0,0.35)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = sg;
  x.fillRect(0, 0, 70, H);
  return c;
}
