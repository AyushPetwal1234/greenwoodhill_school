/** Small formatting helpers for the LMS pages (IST, deterministic). */
const TZ = "Asia/Kolkata";

export const fmtDate = (isoStr: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(isoStr).toLocaleDateString("en-IN", { ...opts, timeZone: TZ });
export const fmtDateTime = (isoStr: string) =>
  new Date(isoStr).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: TZ });

/** "in 3 days", "2 days ago", "today" relative to now (calendar days in IST). */
export function relDays(isoStr: string, now: number) {
  const day = (ms: number) => Math.floor((ms + 5.5 * 3600_000) / 86_400_000);
  const d = day(Date.parse(isoStr)) - day(now);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

export const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Today's date (IST) as YYYY-MM-DD, offset by `days`. */
export function istDate(now: number, days = 0) {
  return new Date(now + days * 86_400_000 + 5.5 * 3600_000).toISOString().slice(0, 10);
}
