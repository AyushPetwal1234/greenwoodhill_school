import type { Metadata } from "next";
import TeacherPage from "@/components/teacher/TeacherPage";
import "../../student/student-c.css";

export const metadata: Metadata = { title: "C · Staff portal (sample)" };

/** Staff portal and classroom (LMS), direction C. Shared logic in src/components/teacher and src/components/lms. */
export default async function Page({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ path }, sp] = await Promise.all([params, searchParams]);
  return <TeacherPage theme="c" path={path} signedOut={sp.signedout === "1"} />;
}
