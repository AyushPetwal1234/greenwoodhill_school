import Week from "@/components/d/Week";
import { getPublicCms } from "@/lib/cms/public";

/** Concept D's "This week at school" stories and Coming up rail from the CMS. */
export default async function WeekLive() {
  const { week, events } = await getPublicCms();
  return <Week upcoming={events} week={week} />;
}
