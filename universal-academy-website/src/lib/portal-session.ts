/**
 * Shared session kit for the demo portals (student, teacher): an HMAC-SHA256 signed, HttpOnly cookie,
 * a scrypt password check and a small in-memory brake on repeated failed logins.
 * Server only (node:crypto).
 */
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type Session = { sub: string; iat: number; exp: number };

const REMEMBER_S = 60 * 60 * 24 * 30; // 30 days
const SESSION_S = 60 * 60 * 12; // 12 hours when "Remember me" is off

const g = globalThis as typeof globalThis & { __uaPortalSecrets?: Record<string, Buffer> };

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

/**
 * One signed-cookie session per portal. The secret comes from `envVar` (16+ chars) or is random per server
 * start; it is kept on globalThis so dev hot reloads don't sign everyone out.
 */
export function sessionKit({ cookie, envVar }: { cookie: string; envVar: string }) {
  function secret(): Buffer {
    const env = process.env[envVar];
    if (env && env.length >= 16) return Buffer.from(env, "utf8");
    const all = (g.__uaPortalSecrets ??= {});
    return (all[cookie] ??= randomBytes(32));
  }
  const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

  function encode(sub: string, remember: boolean): { value: string; maxAge?: number } {
    const now = Math.floor(Date.now() / 1000);
    const ttl = remember ? REMEMBER_S : SESSION_S;
    const body = Buffer.from(JSON.stringify({ sub, iat: now, exp: now + ttl } satisfies Session)).toString("base64url");
    // Without "Remember me" the cookie is a browser-session cookie; the payload still expires after 12 h.
    return { value: `${body}.${sign(body)}`, maxAge: remember ? ttl : undefined };
  }

  function decode(value: string | undefined): Session | null {
    if (!value) return null;
    const [body, mac] = value.split(".");
    if (!body || !mac) return null;
    const want = Buffer.from(sign(body));
    const got = Buffer.from(mac);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    try {
      const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
      if (typeof s.sub !== "string" || typeof s.exp !== "number") return null;
      if (s.exp < Math.floor(Date.now() / 1000)) return null;
      return s;
    } catch {
      return null;
    }
  }

  async function get(): Promise<Session | null> {
    const jar = await cookies();
    return decode(jar.get(cookie)?.value);
  }

  async function set(sub: string, remember: boolean) {
    const { value, maxAge } = encode(sub, remember);
    (await cookies()).set(cookie, value, { ...cookieOptions, ...(maxAge ? { maxAge } : {}) });
  }

  async function clear() {
    (await cookies()).set(cookie, "", { ...cookieOptions, maxAge: 0 });
  }

  return { cookie, encode, decode, get, set, clear };
}

export function scryptAsync(pw: string, salt: Buffer, keylen: number, opts: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(pw, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))));
}

export type Credential = { salt: string; hash: string; params: { N: number; r: number; p: number; keylen: number } };

/** Constant-time check of a password against a stored scrypt hash. Always runs scrypt. */
export async function passwordMatches(password: string, c: Credential): Promise<boolean> {
  const { N, r, p, keylen } = c.params;
  const key = await scryptAsync(password, Buffer.from(c.salt, "hex"), keylen, { N, r, p });
  const expected = Buffer.from(c.hash, "hex");
  return expected.length === key.length && timingSafeEqual(expected, key);
}

/** A small in-memory brake on repeated failures per client address (demo only; per server process). */
export function loginBrake({ max = 8, windowMs = 10 * 60 * 1000 } = {}) {
  const fails = new Map<string, { n: number; until: number }>();
  const key = (req: Request) => req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return {
    blocked(req: Request) {
      const f = fails.get(key(req));
      return !!f && f.n >= max && f.until > Date.now();
    },
    async fail(req: Request) {
      const k = key(req);
      const now = Date.now();
      const f = fails.get(k);
      const cur = f && f.until > now ? f : { n: 0, until: now + windowMs };
      fails.set(k, { n: cur.n + 1, until: cur.until });
      await new Promise((r) => setTimeout(r, 350));
    },
    clear(req: Request) {
      fails.delete(key(req));
    },
  };
}
