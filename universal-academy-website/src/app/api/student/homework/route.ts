import { NextResponse } from "next/server";
import { getSession } from "@/components/student/server/session";
import { getHomeworkDone, setHomeworkDone } from "@/components/student/server/store";
import { homework } from "@/content/student-demo";
import { getLms } from "@/lib/lms/store";

/** Homework "done" ticks for the signed-in sample student, persisted in web/data/student.json. */
export const runtime = "nodejs";

const IDS = new Set(homework.map((h) => h.id));

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ done: await getHomeworkDone(s.sub) });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Your session has ended. Please sign in again." }, { status: 401 });
  let body: { id?: unknown; done?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  // Seeded homework, or homework the class teacher set for X-B in the teacher portal.
  const id = typeof body.id === "string" ? body.id : "";
  const known = !!id && (IDS.has(id) || (await getLms()).homework.some((h) => h.id === id && h.cls === "X-B"));
  if (!known || typeof body.done !== "boolean") {
    return NextResponse.json({ error: "Unknown homework item" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, done: await setHomeworkDone(s.sub, id, body.done) });
}
