/** Small, deterministic date helpers (IST). Formatting is hand-rolled so server and browser print the same text. */

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAYS3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const MONTHS3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Ist = { y: number; m: number; d: number; dow: number; mins: number };

const FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The wall clock in Dehradun for a timestamp. */
export function ist(ts: number): Ist {
  const p = Object.fromEntries(FMT.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  const y = Number(p.year), m = Number(p.month) - 1, d = Number(p.day);
  return { y, m, d, dow: new Date(Date.UTC(y, m, d)).getUTCDay(), mins: Number(p.hour) * 60 + Number(p.minute) };
}

/** Midnight UTC of a calendar day, as a number (day arithmetic only). */
export const dayNum = (y: number, m: number, d: number) => Date.UTC(y, m, d) / 86_400_000;

export function fromDayNum(n: number) {
  const dt = new Date(n * 86_400_000);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), dow: dt.getUTCDay() };
}

export function fmtDay(n: number) {
  const { m, d, dow } = fromDayNum(n);
  return `${DAYS3[dow]} ${d} ${MONTHS3[m]}`;
}

export const toMins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** "13:30" → "1:30" (school timetables print 12-hour times without am/pm). */
export function clock(hhmm: string) {
  const h = Number(hhmm.slice(0, 2));
  return `${h > 12 ? h - 12 : h}:${hhmm.slice(3, 5)}`;
}

export function partOfDay(mins: number) {
  return mins < 4 * 60 ? "night" : mins < 12 * 60 ? "morning" : mins < 17 * 60 ? "afternoon" : "evening";
}
