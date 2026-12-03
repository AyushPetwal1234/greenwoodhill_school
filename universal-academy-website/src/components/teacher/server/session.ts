/**
 * Teacher session: its own signed cookie (`ua_teacher`) and secret (`TEACHER_SESSION_SECRET`), on the shared
 * kit in src/lib/portal-session.ts. Server only.
 */
import { demoTeacherCredential } from "@/content/teacher-demo";
import { passwordMatches, sessionKit } from "@/lib/portal-session";

export const teacherSession = sessionKit({ cookie: "ua_teacher", envVar: "TEACHER_SESSION_SECRET" });

/** Returns the teacher id when the staff ID and password match the sample account. */
export async function checkTeacherLogin(staffId: string, password: string): Promise<string | null> {
  const c = demoTeacherCredential;
  const pwOk = await passwordMatches(password, c);
  return pwOk && staffId.trim().toUpperCase() === c.staffId ? c.teacherId : null;
}

/** The signed-in teacher's id, or null. */
export async function teacherId(): Promise<string | null> {
  const s = await teacherSession.get();
  return s?.sub === demoTeacherCredential.teacherId ? s.sub : null;
}
