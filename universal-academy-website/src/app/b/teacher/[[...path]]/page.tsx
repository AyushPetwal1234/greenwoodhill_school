import type { Metadata } from "next";
import TeacherPage from "@/components/teacher/TeacherPage";
import "../../student/student-b.css";

export const metadata: Metadata = { title: "B · Staff portal (sample)" };

/** Staff portal and classroom (LMS), direction B. Shared logic in src/components/teacher and src/components/lms. */
export default async function Page({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ path }, sp] = await Promise.all([params, searchParams]);
  return <TeacherPage theme="b" path={path} signedOut={sp.signedout === "1"} />;
}
