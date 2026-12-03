import { NextResponse } from "next/server";
import { loginBrake } from "@/lib/portal-session";
import { checkTeacherLogin, teacherSession } from "@/components/teacher/server/session";

/** Sample teacher sign-in: checks the fictional account (scrypt hash) and sets the signed `ua_teacher` cookie. */
export const runtime = "nodejs";

const brake = loginBrake();

export async function POST(req: Request) {
  let body: { staffId?: unknown; password?: unknown; remember?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const staffId = typeof body.staffId === "string" ? body.staffId.slice(0, 30) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  const errors: Record<string, string> = {};
  if (!staffId.trim()) errors.staffId = "Enter your staff ID";
  if (!password) errors.password = "Enter your password";
  if (Object.keys(errors).length) return NextResponse.json({ error: "Please fill in the highlighted fields", errors }, { status: 422 });

  if (brake.blocked(req)) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  const id = await checkTeacherLogin(staffId, password);
  if (!id) {
    await brake.fail(req);
    return NextResponse.json({ error: "That staff ID and password don't match. Check them and try again." }, { status: 401 });
  }
  brake.clear(req);
  await teacherSession.set(id, body.remember === true);
  return NextResponse.json({ ok: true });
}
