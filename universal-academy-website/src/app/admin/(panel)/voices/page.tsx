import { PageHead } from "@/components/admin/Shell";
import VoicesAdmin from "@/components/admin/VoicesAdmin";
import { requireAdmin } from "@/lib/cms/auth";
import { houseTotals, listVoices, pointsOf } from "@/lib/cms/voices";
import { rewards } from "@/content/r2/voices";

export const metadata = { title: "Student Voices" };

export default async function Page() {
  await requireAdmin();
  const all = await listVoices();
  const posts = [...all].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).map((v) => ({ ...v, points: pointsOf(v) }));
  return (
    <>
      <PageHead title="Student Voices" lead="Posts written by students arrive here as pending. Read, edit, then approve, feature or send back with a note." />
      <VoicesAdmin posts={posts} houses={houseTotals(all)} rules={{ published: rewards.points.published, featured: rewards.points.featured, pick: rewards.points.editorsPick, cap: rewards.points.monthlyCap }} />
    </>
  );
}
