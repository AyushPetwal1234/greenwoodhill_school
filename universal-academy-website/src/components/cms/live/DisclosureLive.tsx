import { DisclosureTable } from "@/components/r2";
import { connection } from "next/server";
import { publicDisclosure } from "@/lib/cms/disclosure";

/** The mandatory disclosure table with the school's edits, documents and confirmations. */
export default async function DisclosureLive() {
  await connection();
  const { sections, meta } = await publicDisclosure();
  return <DisclosureTable sections={sections} meta={meta} />;
}
