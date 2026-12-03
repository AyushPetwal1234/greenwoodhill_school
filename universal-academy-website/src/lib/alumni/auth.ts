import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Alumnus } from "@/content/alumni";
import { getData } from "./store";

/**
 * Demo session for the alumni portal (server only).
 *  - Passwords: scrypt (N=16384, r=8, p=1, 32-byte key, 16-byte random salt), stored as "scrypt$salt$hash".
 *  - Session: HttpOnly, SameSite=Lax cookie "<base64url payload>.<HMAC-SHA256>". The secret comes from
 *    ALUMNI_SESSION_SECRET, or a random value generated once per server start (fine for a local demo:
 *    restarting the server signs everyone out).
 */

export const SESSION_COOKIE = "ua_alumni_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const g = globalThis as unknown as { __uaAlumniSecret?: Buffer };
function secret(): Buffer {
  const env = process.env.ALUMNI_SESSION_SECRET;
  if (env && env.length >= 16) return Buffer.from(env);
  return (g.__uaAlumniSecret ??= randomBytes(32));
}

function scrypt(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password, salt, 32, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${(await scrypt(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, salt, hex] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const actual = await scrypt(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(uid: string): string {
  const payload = Buffer.from(JSON.stringify({ uid, exp: Date.now() + MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decode(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid: string; exp: number };
    return typeof uid === "string" && exp > Date.now() ? uid : null;
  } catch {
    return null;
  }
}

/** Call only from a Server Action or Route Handler. */
export async function startSession(uid: string) {
  (await cookies()).set(SESSION_COOKIE, encode(uid), {
    httpOnly: true,
    sameSite: "lax",
    // The demo is served over plain http on 127.0.0.1 (dev and `next start`); set ALUMNI_SECURE_COOKIE=1 behind https.
    secure: process.env.ALUMNI_SECURE_COOKIE === "1",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function sessionUserId(): Promise<string | null> {
  return decode((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function currentUser(): Promise<Alumnus | null> {
  const uid = await sessionUserId();
  if (!uid) return null;
  const { alumni } = await getData();
  return alumni.find((a) => a.id === uid) ?? null;
}

/** Gate for portal pages and actions: signed-out visitors go to the login page. */
export async function requireUser(): Promise<Alumnus> {
  const user = await currentUser();
  if (!user) redirect("/alumni/login");
  return user;
}
