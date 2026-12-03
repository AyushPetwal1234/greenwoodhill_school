import { useSyncExternalStore } from "react";

/**
 * A shared, coarse clock for the dashboard. Hydrates with the server's request time (so the first client
 * render matches the HTML) and then ticks every `TICK` ms.
 */
const TICK = 15_000;
const listeners = new Set<() => void>();
let timer: number | undefined;
function subscribe(cb: () => void) {
  listeners.add(cb);
  if (timer === undefined) timer = window.setInterval(() => listeners.forEach((l) => l()), TICK);
  return () => {
    listeners.delete(cb);
    if (!listeners.size) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}
const snap = () => Math.floor(Date.now() / TICK) * TICK;

export function useNow(serverNow: number): number {
  return useSyncExternalStore(subscribe, snap, () => Math.floor(serverNow / TICK) * TICK);
}

export * from "./schoolday";
