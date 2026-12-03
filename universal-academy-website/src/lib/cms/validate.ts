/** Server-side input checks for every admin write. Text is stored as plain text; React escapes it on render. */
export class Invalid extends Error {
  status = 422;
  constructor(message: string, public field?: string) {
    super(message);
  }
}

const CTRL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export function text(v: unknown, label: string, { min = 0, max = 200, multiline = false }: { min?: number; max?: number; multiline?: boolean } = {}): string {
  if (v === undefined || v === null) v = "";
  if (typeof v !== "string") throw new Invalid(`${label} must be text`, label);
  let s = v.replace(/\r\n?/g, "\n").replace(CTRL, "");
  s = multiline ? s.replace(/[ \t]+\n/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim() : s.replace(/\s+/g, " ").trim();
  if (s.length < min) throw new Invalid(min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`, label);
  if (s.length > max) throw new Invalid(`${label} must be at most ${max} characters`, label);
  return s;
}

export function oneOf<T extends string>(v: unknown, list: readonly T[], label: string): T {
  if (typeof v !== "string" || !(list as readonly string[]).includes(v)) throw new Invalid(`Choose a valid ${label}`, label);
  return v as T;
}

export function bool(v: unknown): boolean {
  return v === true || v === "true";
}

/** An ISO date (YYYY-MM-DD) that really exists, or "" when `optional`. */
export function isoDate(v: unknown, label: string, optional = false): string {
  if (v === undefined || v === null || v === "") {
    if (optional) return "";
    throw new Invalid(`${label} is required`, label);
  }
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Invalid(`${label} must be a date`, label);
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw new Invalid(`${label} is not a real date`, label);
  const y = d.getUTCFullYear();
  if (y < 2000 || y > 2100) throw new Invalid(`${label} is out of range`, label);
  return v;
}

export function idParam(v: unknown): string {
  if (typeof v !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(v)) throw new Invalid("Bad id");
  return v;
}

export const wordCount = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

/** Stops spreadsheets from running a cell that starts with = + - @ as a formula. */
export const csvCell = (v: unknown) => {
  let s = v === undefined || v === null ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
