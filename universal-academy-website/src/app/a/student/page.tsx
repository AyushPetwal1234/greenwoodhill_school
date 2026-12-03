import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "./student-a.css";

export const metadata: Metadata = { title: "A · Student portal (demo)" };

/** Demo student portal, direction A (Rooted in the Doon). Shared logic in src/components/student. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <StudentPage theme="a" signedOut={sp.signedout === "1"} />;
}
