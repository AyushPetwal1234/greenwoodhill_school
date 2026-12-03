/** The school day: bells, slots and "now" (pure, safe on the server). The ticking clock hook is in clock.ts. */
import { bells, timetable, type Bell, type Lesson } from "@/content/student-demo";
import { ist, toMins, type Ist } from "./dates";

/* ───────── the school day ───────── */

export const DAY_START = toMins(bells[0].start);
export const DAY_END = toMins(bells[bells.length - 1].end);
/** Shown when school is closed (evenings, Sundays) so a "current period" is still visible in the demo. */
export const DEMO_MINS = 11 * 60 + 5;

export type Slot = { bell: Bell; lesson: (Lesson & { cls?: string }) | null; s: number; e: number };

export type Day = {
  t: Ist;
  /** Day of the week the timetable is for (Sunday shows Monday). */
  dow: number;
  live: boolean;
  /** Minutes since midnight used for "now": the real time while school is open, otherwise the demo clock. */
  mins: number;
  slots: Slot[];
  cur?: Slot;
  next?: Slot;
};

export function schoolDay(ts: number, table: Record<number, (Lesson & { cls?: string })[]> = timetable): Day {
  const t = ist(ts);
  const live = t.dow >= 1 && t.dow <= 6 && t.mins >= DAY_START && t.mins < DAY_END;
  const mins = live ? t.mins : DEMO_MINS;
  const dow = t.dow === 0 ? 1 : t.dow;
  const lessons = table[dow];
  let n = 0;
  const slots = bells.map((bell) => ({ bell, lesson: bell.kind === "period" ? lessons[n++] : null, s: toMins(bell.start), e: toMins(bell.end) }));
  const cur = slots.find((x) => mins >= x.s && mins < x.e);
  const next = slots.find((x) => x.bell.kind === "period" && x.s >= (cur ? cur.e : mins));
  return { t, dow, live, mins, slots, cur, next };
}

export const slotName = (x: Slot) => x.lesson?.subject ?? x.bell.label;
