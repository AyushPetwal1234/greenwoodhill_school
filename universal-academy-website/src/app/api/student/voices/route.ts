import { NextResponse } from "next/server";
import { getSession } from "@/components/student/server/session";
import { demoStudent } from "@/content/student-demo";
import { sameOrigin } from "@/lib/cms/auth";
import { logActivity } from "@/lib/cms/activity";
import { submitVoice } from "@/lib/cms/voices";
import { Invalid } from "@/lib/cms/validate";

/** The signed-in sample student sends a Student Voices post. It arrives as "pending" for a teacher-editor. */
export const runtime = "nodejs";

/** The sample student's house is fixed for the demo. */
export const STUDENT_HOUSE = "Green";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked" }, { status: 403 });
  const s = await getSession();
  if (!s || s.sub !== demoStudent.id) return NextResponse.json({ error: "Your session has ended. Please sign in again." }, { status: 401 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    // Author is always the signed-in student: first name and class only, taken from the account, not the form.
    const v = await submitVoice({ title: b.title, category: b.category, body: b.body, firstName: demoStudent.first, cls: `${demoStudent.cls}-${demoStudent.section}`, house: STUDENT_HOUSE }, s.sub);
    await logActivity("Student portal", "new Student Voices post", `${v.title} (${v.firstName}, ${v.cls})`);
    return NextResponse.json({ ok: true, id: v.id });
  } catch (e) {
    if (e instanceof Invalid) return NextResponse.json({ error: e.message, field: e.field }, { status: 422 });
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
