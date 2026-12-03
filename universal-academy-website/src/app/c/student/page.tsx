import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "./student-c.css";

export const metadata: Metadata = { title: "C · Student portal (demo)" };

/** Demo student portal, direction C (The Greenwood Standard). Shared logic in src/components/student. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <StudentPage theme="c" signedOut={sp.signedout === "1"} />;
}
