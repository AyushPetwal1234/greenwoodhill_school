import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "../student-c.css";

export const metadata: Metadata = { title: "C · My classes (sample)" };

/** The pupil's classroom (LMS) pages, direction C: /c/student/classes/… */
export default async function Page({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return <StudentPage theme="c" path={path} />;
}
