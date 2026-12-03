/** Notices, events and "This week at school": seeded from src/content/school.ts, edited in the admin. */
import { events as seedEvents, news as seedNews, thisWeek } from "@/content/school";
import registry from "@/content/media.generated.json";
import { EVENT_KINDS, NOTICE_CATEGORIES, type Notice, type SchoolEvent, type Week, type WeekDay } from "./types";
import { getDoc, listDocs, docUrl } from "./documents";
import { nowIso, read, today, uid, update } from "./store";
import { Invalid, isoDate, oneOf, text } from "./validate";

const AT = "2026-04-01T00:00:00.000Z";

const noticeSeed = (): Notice[] => {
  const dates = ["2026-04-01", "2026-04-01", "2026-10-01", "2026-04-01", "2025-04-01"];
  return seedNews.map((n, i) => ({
    id: `n${i + 1}`, title: n.title, body: n.body, category: n.tag as Notice["category"], date: dates[i], dateLabel: n.date,
    publishAt: "", expiresAt: n.expires, docId: "", status: "published", createdAt: AT, updatedAt: AT, by: "Seed",
  }));
};
const eventSeed = (): SchoolEvent[] =>
  seedEvents.map((e, i) => ({
    id: `e${i + 1}`, title: e.title, kind: e.kind as SchoolEvent["kind"], date: e.date, endDate: "", detail: e.detail, docId: "",
    publishAt: "", expiresAt: "", status: "published", createdAt: AT, updatedAt: AT, by: "Seed",
  }));
const weekSeed = (): Week => ({
  week: thisWeek.week, range: thisWeek.range, note: thisWeek.note, updatedAt: AT, by: "Seed",
  days: thisWeek.days.map((d) => ({ day: d.day, date: d.date, title: d.title, who: d.who, image: d.image, docId: "" })),
});

export const listNotices = () => read("notices", noticeSeed);
export const listEvents = () => read("events", eventSeed);
export const getWeek = () => read("week", weekSeed);
export const seeds = { notices: noticeSeed, events: eventSeed, week: weekSeed };

async function checkDoc(id: unknown, imageOnly = false): Promise<string> {
  if (id === undefined || id === null || id === "") return "";
  if (typeof id !== "string") throw new Invalid("Bad attachment", "docId");
  const d = await getDoc(id);
  if (!d) throw new Invalid("That attachment no longer exists", "docId");
  if (imageOnly && !["jpg", "png"].includes(d.ext)) throw new Invalid("Choose a JPG or PNG image", "docId");
  return id;
}

function order(a: string, b: string, la: string, lb: string) {
  if (a && b && b < a) throw new Invalid(`${lb} cannot be before ${la}`, lb);
}

/* ------------------------------ notices ------------------------------ */
export async function validateNotice(b: Record<string, unknown>): Promise<Omit<Notice, "id" | "createdAt" | "updatedAt" | "by">> {
  const date = isoDate(b.date || today(), "Date");
  const publishAt = isoDate(b.publishAt, "Publish on", true);
  const expiresAt = isoDate(b.expiresAt, "Expires on", true);
  order(publishAt || date, expiresAt, "publish date", "Expires on");
  return {
    title: text(b.title, "Title", { min: 1, max: 140 }),
    body: text(b.body, "Details", { max: 1200, multiline: true }),
    category: oneOf(b.category, NOTICE_CATEGORIES, "category"),
    date, publishAt, expiresAt,
    docId: await checkDoc(b.docId),
    status: oneOf(b.status ?? "published", ["draft", "published"] as const, "status"),
  };
}
export async function saveNotice(id: string | null, b: Record<string, unknown>, by: string) {
  const v = await validateNotice(b);
  const at = nowIso();
  let out: Notice | undefined;
  await update("notices", noticeSeed, (all) => {
    if (!id) return [(out = { id: uid("n"), ...v, createdAt: at, updatedAt: at, by }), ...all];
    return all.map((n) => (n.id === id ? (out = { ...n, ...v, dateLabel: v.date === n.date ? n.dateLabel : undefined, updatedAt: at, by }) : n));
  });
  if (!out) throw new Invalid("Notice not found");
  return out;
}
export async function deleteNotice(id: string) {
  let gone: Notice | undefined;
  await update("notices", noticeSeed, (all) => all.filter((n) => (n.id === id ? ((gone = n), false) : true)));
  if (!gone) throw new Invalid("Notice not found");
  return gone;
}

/* ------------------------------ events ------------------------------- */
export async function saveEvent(id: string | null, b: Record<string, unknown>, by: string) {
  const date = isoDate(b.date, "Date");
  const endDate = isoDate(b.endDate, "End date", true);
  const publishAt = isoDate(b.publishAt, "Publish on", true);
  const expiresAt = isoDate(b.expiresAt, "Expires on", true);
  order(date, endDate, "start date", "End date");
  const v = {
    title: text(b.title, "Title", { min: 1, max: 120 }),
    kind: oneOf(b.kind, EVENT_KINDS, "type"),
    date, endDate,
    detail: text(b.detail, "Short detail", { max: 160 }),
    docId: await checkDoc(b.docId),
    publishAt, expiresAt,
    status: oneOf(b.status ?? "published", ["draft", "published"] as const, "status"),
  };
  const at = nowIso();
  let out: SchoolEvent | undefined;
  await update("events", eventSeed, (all) => {
    if (!id) return [(out = { id: uid("e"), ...v, createdAt: at, updatedAt: at, by }), ...all];
    return all.map((e) => (e.id === id ? (out = { ...e, ...v, updatedAt: at, by }) : e));
  });
  if (!out) throw new Invalid("Event not found");
  return out;
}
export async function deleteEvent(id: string) {
  let gone: SchoolEvent | undefined;
  await update("events", eventSeed, (all) => all.filter((e) => (e.id === id ? ((gone = e), false) : true)));
  if (!gone) throw new Invalid("Event not found");
  return gone;
}

/* ------------------------------- week -------------------------------- */
export const mediaLibrary = Object.entries(registry as Record<string, { src: string; alt: string; tags: string[] }>).map(([key, m]) => ({ key, src: m.src, alt: m.alt, tags: m.tags }));

export async function saveWeek(b: Record<string, unknown>, by: string): Promise<Week> {
  const raw = b.days;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 7) throw new Invalid("A week has 1 to 7 days", "days");
  const keys = new Set(mediaLibrary.map((m) => m.key));
  const days: WeekDay[] = [];
  for (const [i, r] of raw.entries()) {
    const d = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const docId = await checkDoc(d.docId, true);
    const image = typeof d.image === "string" ? d.image : "";
    if (!docId && !keys.has(image)) throw new Invalid(`Day ${i + 1}: choose a photo`, "days");
    days.push({
      day: text(d.day, `Day ${i + 1} name`, { min: 1, max: 10 }),
      date: text(d.date, `Day ${i + 1} date`, { min: 1, max: 20 }),
      title: text(d.title, `Day ${i + 1} title`, { min: 1, max: 100 }),
      who: text(d.who, `Day ${i + 1} caption`, { max: 80 }),
      image: docId ? "" : image,
      docId,
    });
  }
  const w = Number(b.week);
  if (!Number.isInteger(w) || w < 1 || w > 53) throw new Invalid("Week number must be 1 to 53", "week");
  const next: Week = { week: w, range: text(b.range, "Date range", { min: 1, max: 40 }), note: text(b.note, "Note", { max: 200 }), days, updatedAt: nowIso(), by };
  await update("week", weekSeed, () => next);
  return next;
}

/* --------------------------- public (site) --------------------------- */
const inWindow = (publishAt: string, expiresAt: string, t: string) => (!publishAt || publishAt <= t) && (!expiresAt || expiresAt >= t);

export type PublicNotice = { id: string; title: string; body: string; tag: string; date: string; href: string | null };
export type PublicEvent = { id: string; date: string; day: string; month: string; title: string; kind: string; detail: string; href: string | null };
export type PublicWeek = { week: number; range: string; note: string; days: { day: string; date: string; title: string; who: string; image: string; src: string; alt: string }[] };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtShort = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

export const noticeLive = (n: Notice, t = today()) => n.status === "published" && inWindow(n.publishAt, n.expiresAt, t);
export const eventLive = (e: SchoolEvent, t = today()) => e.status === "published" && inWindow(e.publishAt, e.expiresAt, t) && (e.endDate || e.date) >= t;

export async function publicNotices(): Promise<PublicNotice[]> {
  const t = today();
  const [all, docs] = await Promise.all([listNotices(), listDocs()]);
  return all.filter((n) => noticeLive(n, t) && n.publishAt <= t).map((n) => {
    const d = n.docId ? docs.find((x) => x.id === n.docId && x.visible) : undefined;
    return { id: n.id, title: n.title, body: n.body, tag: n.category, date: n.dateLabel ?? fmtShort(n.date), href: d ? docUrl(d) : null };
  });
}

export async function publicEvents(): Promise<PublicEvent[]> {
  const t = today();
  const [all, docs] = await Promise.all([listEvents(), listDocs()]);
  return all.filter((e) => eventLive(e, t)).sort((a, b) => a.date.localeCompare(b.date)).map((e) => {
    const d = e.docId ? docs.find((x) => x.id === e.docId && x.visible) : undefined;
    return { id: e.id, date: e.date, day: e.date.slice(8, 10), month: MONTHS[Number(e.date.slice(5, 7)) - 1], title: e.title, kind: e.kind, detail: e.detail, href: d ? docUrl(d) : null };
  });
}

export async function publicWeek(): Promise<PublicWeek> {
  const [w, docs] = await Promise.all([getWeek(), listDocs()]);
  const lib = new Map(mediaLibrary.map((m) => [m.key, m]));
  return {
    week: w.week, range: w.range, note: w.note,
    days: w.days.map((d) => {
      const doc = d.docId ? docs.find((x) => x.id === d.docId) : undefined;
      const m = lib.get(d.image) ?? lib.get("campus-main")!;
      return doc ? { ...d, src: docUrl(doc), alt: d.title } : { ...d, src: m.src, alt: m.alt };
    }),
  };
}
