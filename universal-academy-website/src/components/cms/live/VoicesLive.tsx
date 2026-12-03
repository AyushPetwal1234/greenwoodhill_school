import { VoicesFeed } from "@/components/r2";
import { getPublicCms } from "@/lib/cms/public";

/** Published Student Voices posts (parent consent on file, teacher approved). */
export default async function VoicesLive({ limit }: { limit?: number }) {
  const { voices } = await getPublicCms();
  return <VoicesFeed limit={limit} posts={voices.posts} writer={voices.writer} />;
}
