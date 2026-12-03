/** Shared state between the Tiffin hero (DOM, blobs, scroll) and its lazily loaded Three.js scene. */

export type SceneApi = {
  /** Advance the simulation and render one frame. dt = 0 renders a still frame. */
  step: (dt: number, t: number) => void;
  /** Re-measure the stage, the card slots and the copy's safe zones. */
  resize: () => void;
  /** Begin writing the notes (after the intro). */
  startNotes: () => void;
};

export type TiffinRuntime = {
  /** 0 → 1 through the pinned "tip the bag out" sequence. */
  progress: number;
  W: number;
  H: number;
  mobile: boolean;
  /** prefers-reduced-motion: a still, composed frame with the objects resting on the cards. */
  rm: boolean;
  /** Current vertical offset (px) of the headline block as it scrolls away. */
  copyDy: number;
  introDone: boolean;
  scene: SceneApi | null;
  /** Ask for a frame (the loop may be paused). */
  kick: () => void;
};

export const MOBILE_MQ = "(max-width: 760px)";

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export type Rect = { x: number; y: number; w: number; h: number };

/** Layout box of `el` relative to `root`, ignoring CSS transforms (walks the offsetParent chain). */
export function layoutRect(el: HTMLElement, root: HTMLElement): Rect {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}
