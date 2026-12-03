import { NextResponse } from "next/server";
import { endAdminSession, sameOrigin } from "@/lib/cms/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Request blocked" }, { status: 403 });
  await endAdminSession();
  return NextResponse.json({ ok: true });
}
