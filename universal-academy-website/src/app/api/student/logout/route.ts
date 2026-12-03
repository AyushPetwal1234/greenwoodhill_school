import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, cookieOptions } from "@/components/student/server/session";

/** Sign out: clears the session cookie, then (for plain form posts) goes back to the portal of the same direction. */
export const runtime = "nodejs";

const BACK = new Set(["/a/student", "/b/student", "/c/student"]);

export async function POST(req: Request) {
  (await cookies()).set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
  let back = "/a/student";
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("form")) {
    const v = (await req.formData()).get("back");
    if (typeof v === "string" && BACK.has(v)) back = v;
    // Relative Location keeps the visitor on the host they used (127.0.0.1 vs localhost).
    return new Response(null, { status: 303, headers: { Location: `${back}?signedout=1` } });
  }
  return NextResponse.json({ ok: true });
}
