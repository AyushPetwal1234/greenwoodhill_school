import { getJson, putJson } from "@/lib/demo-store";
import {
  DEMO_PASSWORD_HASH,
  EVENTS,
  JOBS,
  SEED_ALUMNI,
  type AlumniEvent,
  type Alumnus,
  type Job,
} from "@/content/alumni";

/**
 * Alumni demo store (server only).
 * The static seed in src/content/alumni.ts is merged with runtime writes kept in web/data/alumni.json
 * (git-ignored; D1 row on Cloudflare, see src/lib/demo-store.ts). Writes are serialised through one promise queue, like src/app/api/forms/route.ts.
 * In the real build this becomes Payload CMS collections (Alumni, Events, RSVPs, Opportunities…).
 */

const FILE = "alumni.json";

export type Account = Alumnus & { passHash: string };
export type MentorOffer = { topics: string[]; formats: string[]; capacity: number; note: string; at: string };
export type Query = { ref: string; at: string; name: string; email: string; batch: string; topic: string; message: string };

type Overlay = {
  accounts: Account[];
  edits: Record<string, Partial<Alumnus>>;
  rsvps: Record<string, string[]>;
  jobs: Job[];
  mentorOffers: Record<string, MentorOffer>;
  helps: Record<string, string[]>;
  subscribers: { email: string; at: string }[];
  queries: Query[];
};

const EMPTY: Overlay = { accounts: [], edits: {}, rsvps: {}, jobs: [], mentorOffers: {}, helps: {}, subscribers: [], queries: [] };

async function readOverlay(): Promise<Overlay> {
  const raw = await getJson<Partial<Overlay>>(FILE);
  return raw && typeof raw === "object" ? { ...structuredClone(EMPTY), ...raw } : structuredClone(EMPTY);
}

// One queue per server process (kept on globalThis so dev hot reloads don't create a second one).
const g = globalThis as unknown as { __uaAlumniQueue?: Promise<unknown> };

/** Read-modify-write under the queue. `fn` mutates the overlay and returns a result. */
export async function mutate<T>(fn: (o: Overlay) => T | Promise<T>): Promise<T> {
  const run = (g.__uaAlumniQueue ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const o = await readOverlay();
    const result = await fn(o);
    await putJson(FILE, o);
    return result;
  });
  g.__uaAlumniQueue = run;
  return run;
}

export type EventWithSeats = AlumniEvent & { taken: number; left: number; past: boolean };

export type AlumniData = {
  alumni: Alumnus[];
  events: EventWithSeats[];
  jobs: Job[];
  mentorOffers: Record<string, MentorOffer>;
  helps: Record<string, string[]>;
  overlay: Overlay;
  /** Server time used for past/upcoming decisions; also seeds client countdowns. */
  now: number;
};

function withoutHash(acc: Account): Alumnus {
  const a: Partial<Account> = { ...acc };
  delete a.passHash;
  return a as Alumnus;
}

function applyEdits(a: Alumnus, edits: Overlay["edits"]): Alumnus {
  const e = edits[a.id];
  if (!e) return a;
  return { ...a, ...e, privacy: { ...a.privacy, ...(e.privacy ?? {}) } };
}

export async function getData(now = new Date()): Promise<AlumniData> {
  const o = await readOverlay();
  const alumni: Alumnus[] = [
    ...SEED_ALUMNI.map((a) => applyEdits(a, o.edits)),
    ...o.accounts.map((acc) => applyEdits(withoutHash(acc), o.edits)),
  ];
  const events = EVENTS.map((ev) => {
    const attendees = o.rsvps[ev.id] ?? ev.attendees;
    const taken = Math.min(ev.capacity, ev.baseTaken + attendees.length);
    return { ...ev, attendees, taken, left: ev.capacity - taken, past: new Date(ev.date) < now };
  }).sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const jobs = [...o.jobs, ...JOBS].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  return { alumni, events, jobs, mentorOffers: o.mentorOffers, helps: o.helps, overlay: o, now: now.getTime() };
}

/** Credentials lookup. Seeded alumni share the demo password; joined accounts carry their own scrypt hash. */
export async function findLogin(email: string): Promise<{ id: string; passHash: string } | null> {
  const e = email.trim().toLowerCase();
  const o = await readOverlay();
  for (const a of SEED_ALUMNI) {
    const cur = applyEdits(a, o.edits);
    if (cur.email.toLowerCase() === e) return { id: a.id, passHash: DEMO_PASSWORD_HASH };
  }
  for (const a of o.accounts) {
    const cur = applyEdits(a, o.edits);
    if (cur.email.toLowerCase() === e) return { id: a.id, passHash: a.passHash };
  }
  return null;
}

export async function emailTaken(email: string, exceptId?: string): Promise<boolean> {
  const { alumni } = await getData();
  const e = email.trim().toLowerCase();
  return alumni.some((a) => a.email.toLowerCase() === e && a.id !== exceptId);
}
