import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { checkLogin, COOKIE, cookieOptions, encodeSession } from "@/components/student/server/session";
import { loginBrake } from "@/lib/portal-session";

/** Demo student sign-in. Checks the fictional demo account (scrypt hash) and sets a signed HttpOnly cookie. */
export const runtime = "nodejs";

const brake = loginBrake();

export async function POST(req: Request) {
  let body: { schoolCode?: unknown; admissionNo?: unknown; password?: unknown; remember?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const schoolCode = typeof body.schoolCode === "string" ? body.schoolCode.slice(0, 20) : "";
  const admissionNo = typeof body.admissionNo === "string" ? body.admissionNo.slice(0, 40) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";

  const errors: Record<string, string> = {};
  if (!schoolCode.trim()) errors.schoolCode = "Enter your school code";
  if (!admissionNo.trim()) errors.admissionNo = "Enter your admission number";
  if (!password) errors.password = "Enter your password";
  if (Object.keys(errors).length) return NextResponse.json({ error: "Please fill in the highlighted fields", errors }, { status: 422 });

  if (brake.blocked(req)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }

  const studentId = await checkLogin(schoolCode, admissionNo, password);
  if (!studentId) {
    await brake.fail(req);
    return NextResponse.json({ error: "That admission number and password don't match. Check them and try again." }, { status: 401 });
  }
  brake.clear(req);

  const { value, maxAge } = encodeSession(studentId, body.remember === true);
  (await cookies()).set(COOKIE, value, { ...cookieOptions, ...(maxAge ? { maxAge } : {}) });
  return NextResponse.json({ ok: true });
}
