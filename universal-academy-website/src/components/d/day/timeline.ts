/**
 * The school day as data. Minutes after midnight, IST. One value (the clock) drives the whole scene.
 * The frame is the school's summer day (April – October): 7:40 am to 1:45 pm (content/school.ts `school.timings`).
 * Greenwood is a day school, so after the buses leave the campus is quiet. The order and length of the periods
 * inside the day (break, lunch, games) are illustrative.
 */
export const T0 = 390; // 6:30 am
export const T1 = 1110; // 6:30 pm

export type MomentId = "buses" | "assembly" | "classes" | "break" | "lunch" | "sport" | "home" | "after";

export type Moment = { id: MomentId; label: string; mark: number; icon: string };
/** The labelled moments on the scrubber (mark = where the visitor lands when they pick it). */
export const MOMENTS: Moment[] = [
  { id: "buses", label: "Buses", mark: 425, icon: "🚌" },
  { id: "assembly", label: "Assembly", mark: 492, icon: "🚩" },
  { id: "classes", label: "Classes", mark: 560, icon: "✏️" },
  { id: "break", label: "Break", mark: 628, icon: "🔔" },
  { id: "lunch", label: "Lunch", mark: 698, icon: "🍽️" },
  { id: "sport", label: "Sport", mark: 768, icon: "⚽" },
  { id: "home", label: "Home time", mark: 838, icon: "🏠" },
  { id: "after", label: "After school", mark: 1065, icon: "🌙" },
];

/** Windows used to name the moment at a given time. */
const WINDOWS: [number, number, MomentId | "dawn"][] = [
  [T0, 402, "dawn"],
  [402, 460, "buses"],
  [460, 510, "assembly"], // school begins 7:40
  [510, 615, "classes"],
  [615, 645, "break"],
  [645, 685, "classes"],
  [685, 715, "lunch"],
  [715, 745, "classes"],
  [745, 820, "sport"],
  [820, 880, "home"], // school ends 1:45
  [880, T1 + 1, "after"],
];
export const momentAt = (m: number): MomentId | "dawn" => WINDOWS.find(([a, b]) => m >= a && m < b)?.[2] ?? "after";

/** Which block the "now in class" pulse sits on. */
export type BlockId = "main" | "west" | "library" | "kg";
const ROTA: BlockId[] = ["main", "west", "library", "main", "west"];
export const classBlock = (m: number): BlockId => ROTA[Math.max(0, Math.floor((m - 510) / 36)) % ROTA.length];
const BLOCK_NAME: Record<BlockId, string> = { main: "Academic blocks", west: "Labs", library: "Library", kg: "Early Years" };

export function fmt(m: number): string {
  const t = Math.round(m);
  const h = Math.floor(t / 60) % 24;
  const mm = t % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export type Status = { text: string; link?: { href: string; label: string } };
export function statusFor(m: number): Status {
  const id = momentAt(m);
  switch (id) {
    case "dawn":
      return { text: "Dawn over Mothrowala" };
    case "buses":
      return { text: "Buses arrive at the gate", link: { href: "/d/transport", label: "Find my bus" } };
    case "assembly":
      return { text: m < 505 ? "School begins at 7:40 · assembly on the field" : "Flag up, then off to class" };
    case "classes":
      return { text: `In class · ${BLOCK_NAME[classBlock(m)]}`, link: { href: "/d#why", label: "What we teach" } };
    case "break":
      return { text: "Break · playground and play area" };
    case "lunch":
      return { text: "Lunch" };
    case "sport":
      return { text: "Games on the field", link: { href: "/d/sports", label: "See sports" } };
    case "home":
      return { text: "School ends at 1:45 · buses leave on their routes", link: { href: "/d/transport", label: "Find my bus" } };
    default:
      return m < 1000
        ? { text: "After school · the buses are home and the campus is quiet", link: { href: "#day-boarding", label: "School timings" } }
        : { text: "Evening over the Doon · see you tomorrow", link: { href: "#day-boarding", label: "School timings" } };
  }
}

/** Real time in Dehradun, as minutes after midnight (null if Intl is missing). */
export function istMinutes(d = new Date()): number {
  try {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
    const h = Number(p.find((x) => x.type === "hour")?.value ?? 0);
    const mm = Number(p.find((x) => x.type === "minute")?.value ?? 0);
    return h * 60 + mm;
  } catch {
    return d.getUTCHours() * 60 + d.getUTCMinutes() + 330;
  }
}
export const inSchoolDay = (m: number) => m >= T0 && m <= T1;

/* ----- pacing: the day advances by itself in ~72 s, slowing at each moment ----- */
/** [from, to, weight]: a bigger weight means more seconds per minute of the day. */
const PACE: [number, number, number][] = [
  [T0, 402, 1.5], [402, 460, 3.5], [460, 466, 3], [466, 486, 6], [486, 512, 16], [512, 535, 5], [535, 610, 0.95], [610, 615, 3],
  [615, 640, 5], [640, 645, 3], [645, 680, 1.2], [680, 685, 3], [685, 715, 6], [715, 720, 3], [720, 740, 1.5],
  [740, 745, 3], [745, 818, 4.3], [818, 880, 4.4], [880, T1, 0.5],
];
/** One full pass. The assembly shield gets the longest hold. */
export const DAY_SECONDS = 38;
/** After one pass the day rests here: the shield formed and the flag up. */
export const REST_MIN = 500;
const N = T1 - T0;
const cum = new Float64Array(N + 1);
const wAt = (m: number) => PACE.find(([a, b]) => m >= a && m < b)?.[2] ?? 1;
{
  let s = 0;
  for (let i = 0; i < N; i++) {
    cum[i] = s;
    s += wAt(T0 + i + 0.5);
  }
  cum[N] = s;
  const k = DAY_SECONDS / s;
  for (let i = 0; i <= N; i++) cum[i] *= k;
}
export const minToSec = (m: number) => {
  const x = Math.min(N, Math.max(0, m - T0));
  const i = Math.min(N - 1, Math.floor(x));
  return cum[i] + (cum[i + 1] - cum[i]) * (x - i);
};
export const secToMin = (s: number) => {
  if (s <= 0) return T0;
  if (s >= DAY_SECONDS) return T1;
  let lo = 0;
  let hi = N;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= s) lo = mid;
    else hi = mid;
  }
  return T0 + lo + (s - cum[lo]) / (cum[lo + 1] - cum[lo]);
};
/** Story seconds that pass per minute of the day, at minute m. Figures use it to move at a steady on-screen pace. */
export const secPerMin = (m: number) => {
  const i = Math.min(N - 1, Math.max(0, Math.floor(m - T0)));
  return cum[i + 1] - cum[i];
};
