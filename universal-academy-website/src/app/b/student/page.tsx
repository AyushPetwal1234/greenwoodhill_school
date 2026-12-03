import type { Metadata } from "next";
import StudentPage from "@/components/student/StudentPage";
import "./student-b.css";

export const metadata: Metadata = { title: "B · Student portal (demo)" };

/** Demo student portal, direction B (Every Week Is a Story). Shared logic in src/components/student. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <StudentPage theme="b" signedOut={sp.signedout === "1"} />;
}
