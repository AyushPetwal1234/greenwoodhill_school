"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BATCHES, CITIES, EVENTS, INDUSTRIES, MENTOR_FORMATS, MENTOR_TOPICS, MENTOR_REQUESTS, type Alumnus, type Industry, type Job, type JobType } from "@/content/alumni";
import { endSession, hashPassword, requireUser, startSession, verifyPassword } from "@/lib/alumni/auth";
import { emailTaken, findLogin, mutate } from "@/lib/alumni/store";

/**
 * Server Actions for the alumni demo. Each form action returns a FormState the client shows inline;
 * successful writes revalidate the alumni routes so every page sees the new data.
 */

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> } | undefined;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\d{10,13}$/;

const str = (fd: FormData, k: string, max = 400) => String(fd.get(k) ?? "").trim().slice(0, max);
const values = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, str(fd, k, 2000)]));

function refresh() {
  revalidatePath("/alumni", "layout");
}

function safeNext(raw: string): string {
  return raw.startsWith("/alumni/portal") && !raw.startsWith("//") ? raw : "/alumni/portal";
}

/* ───────── sign in / join / sign out ───────── */

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 200).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const errors: Record<string, string> = {};
  if (!EMAIL.test(email)) errors.email = "Enter the email you registered with";
  if (!password) errors.password = "Enter your password";
  if (Object.keys(errors).length) return { errors, values: { email } };

  const login = await findLogin(email);
  if (!login || !(await verifyPassword(password, login.passHash))) {
    return { message: "That email and password don’t match an alumni account.", errors: { password: "Check your password" }, values: { email } };
  }
  await startSession(login.id);
  redirect(safeNext(str(fd, "next", 200)));
}

const JOIN_KEYS = ["name", "batch", "email", "phone", "profession", "organisation", "industry", "city"];

export async function join(_: FormState, fd: FormData): Promise<FormState> {
  const v = values(fd, JOIN_KEYS);
  const password = String(fd.get("password") ?? "");
  const errors: Record<string, string> = {};
  if (v.name.length < 3) errors.name = "Enter your full name";
  if (!BATCHES.includes(Number(v.batch))) errors.batch = "Choose the year you passed out";
  if (!EMAIL.test(v.email)) errors.email = "Enter a valid email";
  else if (await emailTaken(v.email)) errors.email = "An account with this email already exists. Sign in instead.";
  if (v.phone && !PHONE.test(v.phone.replace(/[\s+\-()]/g, ""))) errors.phone = "Enter a 10-digit mobile number";
  if (v.profession.length < 2) errors.profession = "What do you do now? “Student” is fine.";
  if (!INDUSTRIES.includes(v.industry as Industry)) errors.industry = "Choose an industry";
  if (!CITIES.some((c) => c.id === v.city)) errors.city = "Choose the city closest to you";
  if (password.length < 8) errors.password = "Use at least 8 characters";
  if (fd.get("consent") !== "on") errors.consent = "Please confirm you studied at Greenwood Hills School";
  if (Object.keys(errors).length) return { errors, values: v, message: "Please check the highlighted fields." };

  const base = v.name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "alumnus";
  const passHash = await hashPassword(password);
  const id = await mutate((o) => {
    let id = `${base}-${v.batch.slice(2)}`;
    for (let n = 2; o.accounts.some((a) => a.id === id); n++) id = `${base}-${v.batch.slice(2)}-${n}`;
    const a: Alumnus & { passHash: string } = {
      id,
      name: v.name,
      batch: Number(v.batch),
      stream: "Science",
      profession: v.profession,
      title: v.profession,
      organisation: v.organisation,
      industry: v.industry as Industry,
      city: v.city,
      email: v.email.toLowerCase(),
      phone: v.phone,
      linkedin: "",
      bio: "",
      privacy: { listed: true, showEmail: false, showPhone: false, showCity: true },
      mentor: false,
      mentorTopics: [],
      joinedAt: new Date().toISOString(),
      passHash,
    };
    o.accounts.push(a);
    return id;
  });
  await startSession(id);
  refresh();
  redirect("/alumni/portal?welcome=1");
}

export async function signOut() {
  await endSession();
  redirect("/alumni/login?signedout=1");
}

/* ───────── profile ───────── */

const PROFILE_KEYS = ["name", "profession", "title", "organisation", "industry", "city", "email", "phone", "linkedin", "bio"];

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const v = values(fd, PROFILE_KEYS);
  const errors: Record<string, string> = {};
  if (v.name.length < 3) errors.name = "Enter your full name";
  if (v.profession.length < 2) errors.profession = "Required";
  if (!INDUSTRIES.includes(v.industry as Industry)) errors.industry = "Choose an industry";
  if (!CITIES.some((c) => c.id === v.city)) errors.city = "Choose a city";
  if (!EMAIL.test(v.email)) errors.email = "Enter a valid email";
  else if (await emailTaken(v.email, user.id)) errors.email = "Another account uses this email";
  if (v.phone && !PHONE.test(v.phone.replace(/[\s+\-()]/g, ""))) errors.phone = "Enter a 10-digit mobile number";
  if (v.linkedin && !/^https?:\/\/\S+\.\S+/.test(v.linkedin)) errors.linkedin = "Enter a full link starting with https://";
  if (v.bio.length > 600) errors.bio = "Keep it under 600 characters";
  if (Object.keys(errors).length) return { errors, values: v, message: "Please check the highlighted fields." };

  const on = (k: string) => fd.get(k) === "on";
  const topics = fd.getAll("mentorTopics").map(String).filter((t) => (MENTOR_TOPICS as readonly string[]).includes(t));
  await mutate((o) => {
    o.edits[user.id] = {
      ...(o.edits[user.id] ?? {}),
      name: v.name,
      profession: v.profession,
      title: v.title || v.profession,
      organisation: v.organisation,
      industry: v.industry as Industry,
      city: v.city,
      email: v.email.toLowerCase(),
      phone: v.phone,
      linkedin: v.linkedin,
      bio: v.bio,
      mentor: on("mentor"),
      mentorTopics: on("mentor") ? topics : [],
      privacy: { listed: on("listed"), showEmail: on("showEmail"), showPhone: on("showPhone"), showCity: on("showCity") },
    };
  });
  refresh();
  return { ok: true, message: "Profile saved. Your batch-mates see the update straight away." };
}

/* ───────── events ───────── */

export async function toggleRsvp(eventId: string): Promise<{ going: boolean; taken: number; left: number; error?: string }> {
  const user = await requireUser();
  const ev = EVENTS.find((e) => e.id === eventId);
  if (!ev) return { going: false, taken: 0, left: 0, error: "Event not found" };
  if (new Date(ev.date) < new Date()) return { going: false, taken: 0, left: 0, error: "This event has already happened" };
  const res = await mutate((o) => {
    const list = [...(o.rsvps[ev.id] ?? ev.attendees)];
    const i = list.indexOf(user.id);
    let error: string | undefined;
    if (i >= 0) list.splice(i, 1);
    else if (ev.baseTaken + list.length >= ev.capacity) error = "Sorry, this event is full";
    else list.push(user.id);
    o.rsvps[ev.id] = list;
    const taken = Math.min(ev.capacity, ev.baseTaken + list.length);
    return { going: list.includes(user.id), taken, left: ev.capacity - taken, error };
  });
  refresh();
  return res;
}

/* ───────── jobs ───────── */

const JOB_KEYS = ["title", "company", "type", "location", "industry", "deadline", "description", "apply"];
const JOB_TYPES: JobType[] = ["Full-time", "Internship", "Part-time"];

export async function postJob(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const v = values(fd, JOB_KEYS);
  const errors: Record<string, string> = {};
  if (v.title.length < 4) errors.title = "Give the role a title";
  if (v.company.length < 2) errors.company = "Who is hiring?";
  if (!JOB_TYPES.includes(v.type as JobType)) errors.type = "Choose a type";
  if (v.location.length < 2) errors.location = "City, or “Remote”";
  if (!INDUSTRIES.includes(v.industry as Industry)) errors.industry = "Choose an industry";
  if (v.deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(v.deadline) || new Date(v.deadline) < new Date(new Date().toDateString()))) errors.deadline = "Choose today or a later date";
  if (v.description.length < 20) errors.description = "A couple of sentences, at least 20 characters";
  if (!EMAIL.test(v.apply) && !/^https?:\/\/\S+\.\S+/.test(v.apply)) errors.apply = "An email address or a link starting with https://";
  if (Object.keys(errors).length) return { errors, values: v, message: "Please check the highlighted fields." };

  await mutate((o) => {
    const job: Job = {
      id: `j-${Date.now().toString(36)}`,
      title: v.title,
      company: v.company,
      type: v.type as JobType,
      location: v.location,
      remote: fd.get("remote") === "on" || /remote/i.test(v.location),
      industry: v.industry as Industry,
      postedBy: user.id,
      postedAt: new Date().toISOString().slice(0, 10),
      deadline: v.deadline || undefined,
      description: v.description,
      apply: v.apply,
    };
    o.jobs.unshift(job);
  });
  refresh();
  return { ok: true, message: "Posted. Your opportunity is now at the top of the board." };
}

/* ───────── mentoring ───────── */

export async function offerMentoring(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const topics = fd.getAll("topics").map(String).filter((t) => (MENTOR_TOPICS as readonly string[]).includes(t));
  const formats = fd.getAll("formats").map(String).filter((f) => (MENTOR_FORMATS as readonly string[]).includes(f));
  const capacity = Number(fd.get("capacity"));
  const note = str(fd, "note", 600);
  const errors: Record<string, string> = {};
  if (!topics.length) errors.topics = "Choose at least one topic";
  if (!(capacity >= 1 && capacity <= 10)) errors.capacity = "Between 1 and 10 students";
  if (Object.keys(errors).length) return { errors, values: { note, capacity: String(fd.get("capacity") ?? "") }, message: "Please check the highlighted fields." };
  await mutate((o) => {
    o.mentorOffers[user.id] = { topics, formats, capacity, note, at: new Date().toISOString() };
    o.edits[user.id] = { ...(o.edits[user.id] ?? {}), mentor: true, mentorTopics: topics };
  });
  refresh();
  return { ok: true, message: "Thank you. Students can now find you in the mentor list, and the school will match requests to you." };
}

export async function stopMentoring() {
  const user = await requireUser();
  await mutate((o) => {
    delete o.mentorOffers[user.id];
    o.edits[user.id] = { ...(o.edits[user.id] ?? {}), mentor: false, mentorTopics: [] };
  });
  refresh();
}

export async function toggleHelp(requestId: string): Promise<{ helping: boolean; count: number }> {
  const user = await requireUser();
  if (!MENTOR_REQUESTS.some((r) => r.id === requestId)) return { helping: false, count: 0 };
  const res = await mutate((o) => {
    const list = o.helps[requestId] ?? [];
    const i = list.indexOf(user.id);
    if (i >= 0) list.splice(i, 1);
    else list.push(user.id);
    o.helps[requestId] = list;
    return { helping: list.includes(user.id), count: list.length };
  });
  refresh();
  return res;
}

/* ───────── public: newsletter + connect ───────── */

export async function subscribe(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email", 200).toLowerCase();
  if (!EMAIL.test(email)) return { errors: { email: "Enter a valid email" }, values: { email } };
  await mutate((o) => {
    if (!o.subscribers.some((s) => s.email === email)) o.subscribers.push({ email, at: new Date().toISOString() });
  });
  return { ok: true, message: "You’re on the list. The next bulletin arrives in February (demo: nothing is emailed)." };
}

const QUERY_KEYS = ["name", "email", "batch", "topic", "message"];

export async function sendQuery(_: FormState, fd: FormData): Promise<FormState> {
  const v = values(fd, QUERY_KEYS);
  const errors: Record<string, string> = {};
  if (v.name.length < 2) errors.name = "Enter your name";
  if (!EMAIL.test(v.email)) errors.email = "Enter a valid email";
  if (v.batch && !BATCHES.includes(Number(v.batch))) errors.batch = "Choose a batch";
  if (!v.topic) errors.topic = "Choose a topic";
  if (v.message.length < 10) errors.message = "Tell us a little more (10 characters or more)";
  if (Object.keys(errors).length) return { errors, values: v, message: "Please check the highlighted fields." };
  const ref = await mutate((o) => {
    const ref = `GHS-ALQ-${String(o.queries.length + 1).padStart(3, "0")}`;
    o.queries.unshift({ ref, at: new Date().toISOString(), name: v.name, email: v.email, batch: v.batch, topic: v.topic, message: v.message });
    return ref;
  });
  return { ok: true, message: `Thanks, ${v.name.split(" ")[0]}. Your reference is ${ref}. The alumni office replies within two working days.` };
}
