import { NextResponse } from "next/server";
import { teacherSession } from "@/components/teacher/server/session";

/** Sign out of the teacher portal; plain form posts go back to the same direction's sign-in. */
export const runtime = "nodejs";

const BACK = new Set(["/a/teacher", "/b/teacher", "/c/teacher"]);

export async function POST(req: Request) {
  await teacherSession.clear();
  if ((req.headers.get("content-type") ?? "").includes("form")) {
    const v = (await req.formData()).get("back");
    const back = typeof v === "string" && BACK.has(v) ? v : "/a/teacher";
    return new Response(null, { status: 303, headers: { Location: `${back}?signedout=1` } });
  }
  return NextResponse.json({ ok: true });
}
