import { DAY_SECONDS, REST_MIN, T0, T1, minToSec, secToMin } from "./timeline";

/** The one clock. UI and scene both read `min`; only this class writes it. */
export class DayClock {
  min = T0;
  playing = false;
  /** True once one full pass has played and the day is resting on its best frame. */
  finished = false;
  dragging = false;
  /** Set by the stage: false while the hero is off screen or the tab is hidden. */
  active = true;
  reduced = false;
  private s = 0;
  private raf = 0;
  private last = 0;
  private subs = new Set<() => void>();
  /** Smoothed speed of the clock (minutes per second), used for walking animation. */
  speed = 0;

  setDragging(v: boolean) {
    this.dragging = v;
  }
  setActive(v: boolean) {
    this.active = v;
  }
  setReduced(v: boolean) {
    this.reduced = v;
  }
  subscribe(fn: () => void) {
    this.subs.add(fn);
    return () => {
      this.subs.delete(fn);
    };
  }
  private emit() {
    this.subs.forEach((f) => f());
  }
  set(m: number) {
    this.min = Math.min(T1, Math.max(T0, m));
    this.s = minToSec(this.min);
    this.finished = false;
    this.emit();
  }
  play() {
    if (this.reduced) return;
    if (this.finished || this.min >= T1 - 0.5) this.set(T0);
    this.playing = true;
    this.kick();
  }
  pause() {
    this.playing = false;
  }
  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }
  private kick() {
    if (this.raf || typeof window === "undefined") return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.playing && this.active && !this.dragging) {
      this.s += dt;
      const before = this.min;
      this.min = secToMin(this.s);
      this.speed += ((this.min - before) / Math.max(dt, 1e-3) - this.speed) * 0.2;
      if (this.s >= DAY_SECONDS) {
        // one pass is enough: rest on the assembly shield instead of looping
        this.playing = false;
        this.finished = true;
        this.min = REST_MIN;
        this.s = minToSec(REST_MIN);
      }
      this.emit();
    } else this.speed *= 0.8;
    if (this.playing) this.raf = requestAnimationFrame(this.tick);
  };
  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.subs.clear();
  }
}
