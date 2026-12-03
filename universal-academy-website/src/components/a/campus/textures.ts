import * as THREE from "three";
import { rng } from "../hooks";

/** Canvas-generated textures for the stylised campus. Cached per key. */
const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** Draw centred text, shrinking the font until it fits `maxW` (the school name is longer than the board). */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, weight: number, size: number) {
  let px = size;
  g.font = `${weight} ${px}px Georgia, serif`;
  while (px > 10 && g.measureText(text).width > maxW) {
    px -= 1;
    g.font = `${weight} ${px}px Georgia, serif`;
  }
  g.fillText(text, x, y);
}

function finish(c: HTMLCanvasElement, key: string) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
}

export type FacadeStyle = "brick" | "kg" | "hall";

/** Facade: brick with white floor bands and window rows (the real blocks), or bright kindergarten / hall variants. */
export function facade(bays: number, floors: number, style: FacadeStyle, seed = 1): THREE.Texture {
  const key = `f-${bays}-${floors}-${style}-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const BW = 64;
  const FH = style === "hall" ? 112 : 64;
  const [c, g] = canvas(Math.max(64, bays * BW), floors * FH);
  const r = rng(seed);
  const kgCols = ["#F2C14E", "#4E8FD1", "#3BAA6E", "#EF6136", "#B86BC4"];

  if (style === "brick") {
    g.fillStyle = "#9A3B2D";
    g.fillRect(0, 0, c.width, c.height);
    // brick courses
    for (let y = 0; y < c.height; y += 4) {
      g.fillStyle = `rgba(40,10,6,${0.05 + r() * 0.05})`;
      g.fillRect(0, y, c.width, 1);
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? "255,220,200" : "60,15,10"},${0.04 + r() * 0.05})`;
      g.fillRect(r() * c.width, r() * c.height, 10 + r() * 8, 3);
    }
  } else if (style === "kg") {
    g.fillStyle = "#F7ECD3";
    g.fillRect(0, 0, c.width, c.height);
  } else {
    g.fillStyle = "#EDE3D0";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#9A3B2D";
    g.fillRect(0, c.height * 0.62, c.width, c.height * 0.38);
  }

  for (let f = 0; f < floors; f++) {
    const y0 = f * FH;
    // slab band
    g.fillStyle = style === "kg" ? "#F2C14E" : "#F1ECE2";
    g.fillRect(0, y0, c.width, style === "hall" ? 10 : 8);
    for (let b = 0; b < bays; b++) {
      const x0 = b * BW;
      if (style === "brick") {
        if (b % 3 === 0) {
          g.fillStyle = "#EFE9DE";
          g.fillRect(x0, y0, 6, FH);
        }
        // paired windows
        for (const dx of [14, 36]) {
          g.fillStyle = "#F4F1EA";
          g.fillRect(x0 + dx - 2, y0 + 20, 18, 30);
          const grd = g.createLinearGradient(0, y0 + 22, 0, y0 + 48);
          grd.addColorStop(0, "#5E7383");
          grd.addColorStop(1, "#26313A");
          g.fillStyle = grd;
          g.fillRect(x0 + dx, y0 + 22, 14, 26);
          g.fillStyle = "#F4F1EA";
          g.fillRect(x0 + dx + 6, y0 + 22, 2, 26);
          g.fillRect(x0 + dx, y0 + 33, 14, 2);
        }
      } else if (style === "kg") {
        const col = kgCols[(b + f) % kgCols.length];
        g.fillStyle = col;
        g.fillRect(x0 + 8, y0 + 16, 48, 40);
        g.fillStyle = "#33495A";
        g.fillRect(x0 + 13, y0 + 21, 38, 30);
        g.fillStyle = col;
        g.fillRect(x0 + 31, y0 + 21, 3, 30);
      } else {
        if (b % 2 === 0) {
          g.fillStyle = "#F7F2E8";
          g.fillRect(x0 + 18, y0 + 22, 28, 40);
          g.fillStyle = "#3A4652";
          g.fillRect(x0 + 21, y0 + 25, 22, 34);
        }
      }
    }
  }
  // plinth
  g.fillStyle = "#EFE9DE";
  g.fillRect(0, c.height - 5, c.width, 5);
  const t = finish(c, key);
  // canvas y=0 is top; floors drawn from top so top band = roof slab. Flip so band sits on top.
  return t;
}

/** Dusty sports field with white track lines and a centre circle. */
export function fieldTexture(): THREE.Texture {
  const key = "field";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(1024, 768);
  const r = rng(7);
  g.fillStyle = "#C6A675";
  g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 260; i++) {
    const x = r() * 1024;
    const y = r() * 768;
    const rad = 20 + r() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const tone = r() > 0.5 ? "214,190,140" : r() > 0.5 ? "150,140,90" : "176,146,98";
    grd.addColorStop(0, `rgba(${tone},0.22)`);
    grd.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.strokeStyle = "rgba(255,255,255,0.85)";
  const lane = (inset: number) => {
    const w = 1024 - inset * 2;
    const h = 768 - inset * 2;
    const rad = h / 2;
    g.beginPath();
    g.moveTo(inset + rad, inset);
    g.lineTo(inset + w - rad, inset);
    g.arc(inset + w - rad, inset + rad, rad, -Math.PI / 2, Math.PI / 2);
    g.lineTo(inset + rad, inset + h);
    g.arc(inset + rad, inset + rad, rad, Math.PI / 2, (3 * Math.PI) / 2);
    g.stroke();
  };
  g.lineWidth = 4;
  [40, 70, 100, 130].forEach(lane);
  g.lineWidth = 3;
  g.beginPath();
  g.arc(512, 384, 70, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(512, 130);
  g.lineTo(512, 638);
  g.stroke();
  // cricket pitch
  g.fillStyle = "rgba(222,204,160,0.8)";
  g.fillRect(470, 340, 84, 88);
  return finish(c, key);
}

/** "GREENWOOD HILLS SCHOOL / DEHRADUN" sign board. */
export function signTexture(): THREE.Texture {
  const key = "sign";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(512, 128);
  g.fillStyle = "#F8F6EF";
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#018349";
  g.textAlign = "center";
  fitText(g, "GREENWOOD HILLS SCHOOL", 256, 66, 484, 700, 43);
  g.font = "600 28px Georgia, serif";
  g.fillStyle = "#EF6136";
  g.fillText("DEHRADUN", 256, 106);
  return finish(c, key);
}

/** Soft round sprite for mist particles. */
export function mistSprite(): THREE.Texture {
  const key = "mist";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,0.9)");
  grd.addColorStop(0.4, "rgba(255,255,255,0.35)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return finish(c, key);
}

/** Soft rectangular contact shadow, used under buildings and houses (baked AO look). */
export function aoTexture(): THREE.Texture {
  const key = "ao";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(128, 128);
  g.filter = "blur(14px)";
  g.fillStyle = "rgba(20,28,22,0.9)";
  g.fillRect(28, 28, 72, 72);
  g.filter = "none";
  return finish(c, key);
}

/** The national flag on the field's flagpole. */
export function flagTexture(): THREE.Texture {
  const key = "flag";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(150, 100);
  g.fillStyle = "#FF9933";
  g.fillRect(0, 0, 150, 34);
  g.fillStyle = "#FFFFFF";
  g.fillRect(0, 33, 150, 34);
  g.fillStyle = "#138808";
  g.fillRect(0, 66, 150, 34);
  g.strokeStyle = "#000080";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(75, 50, 13, 0, Math.PI * 2);
  g.stroke();
  return finish(c, key);
}

/** Green signboard on the main block parapet. */
export function greenSignTexture(): THREE.Texture {
  const key = "gsign";
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(640, 112);
  g.fillStyle = "#0E6B3F";
  g.fillRect(0, 0, 640, 112);
  g.strokeStyle = "#F4E7C2";
  g.lineWidth = 4;
  g.strokeRect(6, 6, 628, 100);
  g.fillStyle = "#FFFFFF";
  g.textAlign = "center";
  fitText(g, "GREENWOOD HILLS SCHOOL", 320, 62, 600, 700, 46);
  g.fillStyle = "#F2C14E";
  fitText(g, "DEHRADUN · CISCE · PLAYGROUP TO XII", 320, 94, 600, 600, 22);
  return finish(c, key);
}

/**
 * One atlas per building: [front facade | side facade | roof colour]. A single material and a single
 * draw call per block (the box's UVs are remapped onto the three regions).
 */
export function facadeAtlas(frontBays: number, sideBays: number, floors: number, style: FacadeStyle, seed = 1): { tex: THREE.Texture; split: [number, number] } {
  const key = `atlas-${frontBays}-${sideBays}-${floors}-${style}-${seed}`;
  const front = facade(frontBays, floors, style, seed).image as HTMLCanvasElement;
  const side = facade(sideBays, floors, style, seed + 1).image as HTMLCanvasElement;
  const W = front.width + side.width + 16;
  const split: [number, number] = [front.width / W, (front.width + side.width) / W];
  const hit = cache.get(key);
  if (hit) return { tex: hit, split };
  const [c, g] = canvas(W, front.height);
  g.drawImage(front, 0, 0);
  g.drawImage(side, front.width, 0);
  g.fillStyle = "#D6CFC2";
  g.fillRect(front.width + side.width, 0, 16, front.height);
  return { tex: finish(c, key), split };
}
