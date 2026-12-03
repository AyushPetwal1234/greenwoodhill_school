/**
 * Demo student session: password check (scrypt) and an HMAC-signed, HttpOnly cookie.
 * Built on the shared kit in src/lib/portal-session.ts. Server only.
 */
import { demoCredential } from "@/content/student-demo";
import { cookieOptions, passwordMatches, sessionKit, type Session } from "@/lib/portal-session";

const kit = sessionKit({ cookie: "ua_student", envVar: "STUDENT_SESSION_SECRET" });

export const COOKIE = kit.cookie;
export { cookieOptions, type Session };
export const encodeSession = kit.encode;
export const decodeSession = kit.decode;

/** Current session from the request cookies (server components, route handlers, server actions). */
export const getSession = kit.get;

/** Returns the student id when school code, admission number and password match the demo account. */
export async function checkLogin(schoolCode: string, admissionNo: string, password: string): Promise<string | null> {
  const c = demoCredential;
  // Always run scrypt so a wrong admission number takes as long as a wrong password.
  const pwOk = await passwordMatches(password, c);
  const idOk = schoolCode.trim().toUpperCase() === c.schoolCode && admissionNo.trim().toUpperCase() === c.admissionNo;
  return pwOk && idOk ? c.studentId : null;
}

/** Wall-clock time of the current request (pages are rendered per request). */
export function requestTime(): number {
  return Date.now();
}
