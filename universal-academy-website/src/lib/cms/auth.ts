/**
 * Staff sign-in for /admin. Own cookie (`ua_admin`, name kept from the first build) on the shared session kit.
 *  - Local: a seeded demo admin (password in docs/CMS_DEMO.md, stored here only as a scrypt hash).
 *  - Cloudflare: the password is the Worker secret ADMIN_PASSWORD. If it is not set, nobody can sign in.
 * Server only.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { loginBrake, passwordMatches, sessionKit, type Credential } from "@/lib/portal-session";
import type { AdminUser } from "./types";

export const ADMIN: AdminUser & { staffId: string } = { id: "admin-gho0101", staffId: "GHO0101", name: "Mrs Kavita Joshi", role: "Office Administrator" };

const credential: Credential = {
  salt: "17cf80b9878bb6de388bc8848a6609ab",
  hash: "ba7678fb96f908daf402085e80b3520e1bb7719e89db38ff6afaa2c14ff1d937",
  params: { N: 16384, r: 8, p: 1, keylen: 32 },
};

const onCloudflare = () => !!(globalThis as Record<symbol, unknown>)[Symbol.for("__cloudflare-context__")];

/** The session secret comes from ADMIN_SESSION_SECRET, else is derived from ADMIN_PASSWORD, else is random per start. */
function ensureSecret() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!process.env.ADMIN_SESSION_SECRET && pw) process.env.ADMIN_SESSION_SECRET = createHash("sha256").update(`ghs-admin-session|${pw}`).digest("hex");
}

const kit = sessionKit({ cookie: "ua_admin", envVar: "ADMIN_SESSION_SECRET" });
export const adminBrake = loginBrake({ max: 6, windowMs: 10 * 60 * 1000 });

/** One staff account: username "admin" (any case) and the password. */
export const ADMIN_USERNAME = "admin";

export async function checkAdminLogin(username: string, password: string): Promise<boolean> {
  const idOk = username.trim().toLowerCase() === ADMIN_USERNAME;
  const secret = process.env.ADMIN_PASSWORD;
  let pwOk: boolean;
  if (secret) {
    const a = createHash("sha256").update(password).digest();
    const b = createHash("sha256").update(secret).digest();
    pwOk = timingSafeEqual(a, b);
  } else if (onCloudflare()) {
    pwOk = false; // never fall back to the demo password on the public site
  } else {
    pwOk = await passwordMatches(password, credential);
  }
  return idOk && pwOk;
}

export async function startAdminSession(remember: boolean) {
  ensureSecret();
  await kit.set(ADMIN.id, remember);
}
export const endAdminSession = () => kit.clear();

/** The signed-in admin, or null. */
export async function adminUser(): Promise<AdminUser | null> {
  ensureSecret();
  const s = await kit.get();
  return s?.sub === ADMIN.id ? { id: ADMIN.id, name: ADMIN.name, role: ADMIN.role } : null;
}

/** For admin pages: redirect to the sign-in page without a session. */
export async function requireAdmin(): Promise<AdminUser> {
  const u = await adminUser();
  if (!u) redirect("/admin/login");
  return u;
}

/** Same-origin check for writes (the cookie is SameSite=Lax; this closes the remaining gaps). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
