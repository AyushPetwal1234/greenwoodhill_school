/** Student Voices: moderation queue, house points and the child-safety rules. */
import { houses as seedHouses, rewards, voices as seedVoices, voiceCategories, type House, type VoicePost } from "@/content/r2/voices";
import { VOICE_CATEGORIES, type VoiceRecord } from "./types";
import { nowIso, read, today, uid, update } from "./store";
import { Invalid, bool, isoDate, oneOf, text, wordCount } from "./validate";

const seed = (): VoiceRecord[] =>
  seedVoices.map((v) => ({
    id: v.id, title: v.title, body: v.excerpt, category: v.category, firstName: v.author.split(",")[0].trim(), cls: v.author.split(",")[1].trim(),
    house: v.house, date: v.date, submittedAt: `${v.date}T09:00:00.000Z`, status: "published", consent: true, featured: v.title === rewards.writerOfTheMonth.reason,
    pick: false, claps: v.claps, editorNote: "", approvedBy: v.approvedBy, awarded: { published: 0, featured: 0, pick: 0 }, seed: true,
    updatedAt: `${v.date}T09:00:00.000Z`, by: "Seed",
  }));

export const listVoices = () => read("voices", seed);

const CLASS_RE = /^(Playgroup|Nursery|LKG|UKG|[IVX]{1,4})(-[A-F])?$/;
const NAME_RE = /^[A-Za-zऀ-ॿ]{2,20}$/;
const houseNames = seedHouses.map((h) => h.name);
const P = rewards.points;

export function validateAuthor(firstName: unknown, cls: unknown, house: unknown) {
  const f = text(firstName, "First name", { min: 1, max: 20 });
  if (!NAME_RE.test(f)) throw new Invalid("First name only: one word, letters only (no surname)", "firstName");
  const c = text(cls, "Class", { min: 1, max: 12 }).toUpperCase().replace("NURSERY", "Nursery");
  if (!CLASS_RE.test(c)) throw new Invalid("Class looks like VIII-B", "cls");
  return { firstName: f[0].toUpperCase() + f.slice(1), cls: c, house: oneOf(house, houseNames, "house") };
}

export async function submitVoice(b: { title: unknown; category: unknown; body: unknown; firstName: unknown; cls: unknown; house: unknown }, studentId: string) {
  const a = validateAuthor(b.firstName, b.cls, b.house);
  const body = text(b.body, "Your post", { min: 1, max: 4000, multiline: true });
  if (wordCount(body) < 80) throw new Invalid(`Write at least 80 words (you have ${wordCount(body)})`, "body");
  const at = nowIso();
  const rec: VoiceRecord = {
    id: uid("v"), title: text(b.title, "Title", { min: 3, max: 100 }), body, category: oneOf(b.category, VOICE_CATEGORIES, "topic"), ...a,
    date: today(), submittedAt: at, status: "pending", consent: false, featured: false, pick: false, claps: 0, editorNote: "",
    approvedBy: { role: "", name: "" }, awarded: { published: 0, featured: 0, pick: 0 }, studentId, updatedAt: at, by: "Student",
  };
  await update("voices", seed, (all) => {
    const mine = all.filter((v) => v.studentId === studentId && v.status === "pending").length;
    if (mine >= 3) throw new Invalid("You already have 3 posts waiting for a teacher. Please wait for them to be reviewed.");
    return [rec, ...all];
  });
  return rec;
}

export const myVoices = async (studentId: string) => (await listVoices()).filter((v) => v.studentId === studentId);

const monthOf = (d: string) => d.slice(0, 7);

/** Moderation actions. Points are stored on the post, so unpublishing takes them away again. */
export async function moderate(id: string, b: Record<string, unknown>, by: string): Promise<VoiceRecord> {
  const action = oneOf(b.action, ["save", "approve", "unpublish", "feature", "unfeature", "pick", "unpick", "return"] as const, "action");
  let out: VoiceRecord | undefined;
  await update("voices", seed, (all) => {
    const cur = all.find((v) => v.id === id);
    if (!cur) throw new Invalid("Post not found");
    const v: VoiceRecord = { ...cur, awarded: { ...cur.awarded } };
    if (action === "save" || action === "approve" || action === "return") {
      if (b.title !== undefined) v.title = text(b.title, "Title", { min: 3, max: 100 });
      if (b.body !== undefined) {
        v.body = text(b.body, "Post", { min: 1, max: 4000, multiline: true });
        if (wordCount(v.body) < 30) throw new Invalid("A post needs at least 30 words", "body");
      }
      if (b.category !== undefined) v.category = oneOf(b.category, VOICE_CATEGORIES, "topic");
      if (b.firstName !== undefined || b.cls !== undefined || b.house !== undefined) Object.assign(v, validateAuthor(b.firstName ?? v.firstName, b.cls ?? v.cls, b.house ?? v.house));
      if (b.consent !== undefined) v.consent = bool(b.consent);
      if (b.editorNote !== undefined) v.editorNote = text(b.editorNote, "Note", { max: 400, multiline: true });
    }
    if (action === "approve") {
      if (!v.consent) throw new Invalid("Tick \"Parent consent on file\" before publishing", "consent");
      if (v.status !== "published") {
        v.status = "published";
        v.date = today();
        v.approvedBy = { role: "Teacher-editor", name: by };
        const month = monthOf(v.date);
        const used = all.filter((o) => o.id !== v.id && o.firstName === v.firstName && o.cls === v.cls && o.status === "published" && monthOf(o.date) === month && o.awarded.published > 0).length;
        v.awarded.published = used < P.monthlyCap ? P.published : 0;
      }
    }
    if (action === "unpublish") v.status = "pending";
    if (action === "return") {
      if (!v.editorNote) throw new Invalid("Write a note so the student knows what to change", "editorNote");
      v.status = "returned";
    }
    if (action === "feature" || action === "pick" || action === "unfeature" || action === "unpick") {
      if (v.status !== "published") throw new Invalid("Publish the post first");
      if (action === "feature") {
        v.featured = true;
        if (!v.awarded.featured) v.awarded.featured = P.featured;
      } else if (action === "unfeature") {
        v.featured = false;
        v.awarded.featured = 0;
      } else if (action === "pick") {
        v.pick = true;
        v.awarded.pick = v.awarded.pick || P.editorsPick;
      } else {
        v.pick = false;
        v.awarded.pick = 0;
      }
    }
    v.updatedAt = nowIso();
    v.by = by;
    out = v;
    let next = all.map((o) => (o.id === id ? v : o));
    // One writer of the month at a time.
    if (action === "feature") next = next.map((o) => (o.id !== id && o.featured ? { ...o, featured: false, awarded: { ...o.awarded, featured: 0 } } : o));
    return next;
  });
  return out!;
}

export async function deleteVoice(id: string) {
  let gone: VoiceRecord | undefined;
  await update("voices", seed, (all) => all.filter((v) => (v.id === id ? ((gone = v), false) : true)));
  if (!gone) throw new Invalid("Post not found");
  return gone;
}

export const pointsOf = (v: VoiceRecord) => (v.status === "published" ? v.awarded.published + v.awarded.featured + v.awarded.pick : 0);

export function houseTotals(all: VoiceRecord[]): House[] {
  return seedHouses.map((h) => ({ ...h, points: h.points + all.filter((v) => v.house === h.name).reduce((n, v) => n + pointsOf(v), 0) }));
}

const words = (s: string) => wordCount(s);
export function toPost(v: VoiceRecord): VoicePost {
  return {
    id: v.id, title: v.title, excerpt: v.body.replace(/\s+/g, " "), category: v.category, author: `${v.firstName}, ${v.cls}`, house: v.house, date: v.date,
    readingMinutes: Math.max(1, Math.round(words(v.body) / 200)), claps: v.claps, approvedBy: v.approvedBy.role ? v.approvedBy : { role: "Teacher-editor", name: "" }, status: "real",
  };
}

export async function publicVoices() {
  const all = await listVoices();
  const pub = all.filter((v) => v.status === "published" && v.consent);
  const feat = pub.filter((v) => v.featured).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  const seedStatus = (v: VoiceRecord) => (v.seed ? rewards.status : "real");
  const posts = pub.map((v) => ({ ...toPost(v), status: seedStatus(v) }));
  const month = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const w = rewards.writerOfTheMonth;
  const writer = feat
    ? { month: feat.seed ? w.month : month(feat.date), author: `${feat.firstName}, ${feat.cls}`, house: feat.house, reason: feat.title, picked: "Chosen by teachers", postId: feat.id }
    : { ...w, postId: "" };
  return { posts, writer, houses: houseTotals(all), categories: voiceCategories };
}
void isoDate;
