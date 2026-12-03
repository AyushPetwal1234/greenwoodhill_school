import { nowIso, read, uid, update } from "./store";
import type { Activity } from "./types";

const seed = (): Activity[] => [];

export const listActivity = (limit = 200) => read("activity", seed).then((a) => a.slice(0, limit));

/** Best effort: a failure to log never blocks the change itself. */
export async function logActivity(by: string, action: string, target: string) {
  try {
    await update("activity", seed, (a) => [{ id: uid("a"), at: nowIso(), by, action, target: target.slice(0, 140) }, ...a].slice(0, 400));
  } catch (e) {
    console.error("[cms] activity", e);
  }
}
