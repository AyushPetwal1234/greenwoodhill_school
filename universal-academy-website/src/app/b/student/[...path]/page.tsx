import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "../student-b.css";

export const metadata: Metadata = { title: "B · My classes (sample)" };

/** The pupil's classroom (LMS) pages, direction B: /b/student/classes/… */
export default async function Page({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return <StudentPage theme="b" path={path} />;
}
