import type { Metadata } from "next";
import TeacherPage from "@/components/teacher/TeacherPage";
import "../../student/student-a.css";

export const metadata: Metadata = { title: "A · Staff portal (sample)" };

/** Staff portal and classroom (LMS), direction A. Shared logic in src/components/teacher and src/components/lms. */
export default async function Page({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ path }, sp] = await Promise.all([params, searchParams]);
  return <TeacherPage theme="a" path={path} signedOut={sp.signedout === "1"} />;
}
