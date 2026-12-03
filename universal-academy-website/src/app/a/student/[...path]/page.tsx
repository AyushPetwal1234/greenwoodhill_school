import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "../student-a.css";

export const metadata: Metadata = { title: "A · My classes (sample)" };

/** The pupil's classroom (LMS) pages, direction A: /a/student/classes/… */
export default async function Page({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return <StudentPage theme="a" path={path} />;
}
