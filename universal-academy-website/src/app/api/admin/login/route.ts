import { NextResponse } from "next/server";
import { adminBrake, checkAdminLogin, sameOrigin, startAdminSession } from "@/lib/cms/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked" }, { status: 403 });
  let b: { username?: unknown; password?: unknown; remember?: unknown };
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const username = typeof b.username === "string" ? b.username.slice(0, 40) : "";
  const password = typeof b.password === "string" ? b.password.slice(0, 200) : "";
  if (!username.trim() || !password) return NextResponse.json({ error: "Enter the username and password" }, { status: 422 });
  if (adminBrake.blocked(req)) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  if (!(await checkAdminLogin(username, password))) {
    await adminBrake.fail(req);
    return NextResponse.json({ error: "That username and password don't match." }, { status: 401 });
  }
  adminBrake.clear(req);
  await startAdminSession(b.remember === true);
  return NextResponse.json({ ok: true });
}
