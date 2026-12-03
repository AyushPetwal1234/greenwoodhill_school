import { News } from "@/components/d/Sections";
import { NewsSection } from "@/components/e/Sections";
import { getPublicCms } from "@/lib/cms/public";

/** Notices and circulars from the CMS, in concept D's or E's own markup. Expired and scheduled items are already filtered out. */
export default async function NoticesLive({ variant }: { variant: "d" | "e" }) {
  const { notices } = await getPublicCms();
  return variant === "d" ? <News items={notices} /> : <NewsSection items={notices} />;
}
