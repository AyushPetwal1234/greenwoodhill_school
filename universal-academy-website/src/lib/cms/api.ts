import { NextResponse } from "next/server";
import { adminUser, sameOrigin } from "./auth";
import { Invalid } from "./validate";
import type { AdminUser } from "./types";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps an admin API handler: session required, same-origin writes, JSON errors. Never cached. */
export async function guard(req: Request, fn: (user: AdminUser) => Promise<unknown>): Promise<Response> {
  try {
    if (req.method !== "GET" && !sameOrigin(req)) throw new HttpError(403, "Request blocked");
    const user = await adminUser();
    if (!user) throw new HttpError(401, "Your session has ended. Please sign in again.");
    const out = await fn(user);
    if (out instanceof Response) return out;
    return NextResponse.json(out ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof Invalid) return NextResponse.json({ error: e.message, field: e.field }, { status: 422 });
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[cms]", e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

export async function jsonBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    if (b && typeof b === "object" && !Array.isArray(b)) return b as Record<string, unknown>;
  } catch {}
  throw new HttpError(400, "Invalid request");
}

const hits = new Map<string, number[]>();
/** Uploads are limited to 20 per 10 minutes per signed-in user. */
export function uploadAllowed(user: string) {
  const now = Date.now();
  const list = (hits.get(user) ?? []).filter((t) => now - t < 600_000);
  if (list.length >= 20) return false;
  hits.set(user, [...list, now]);
  return true;
}

