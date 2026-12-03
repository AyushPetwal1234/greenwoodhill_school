import { HouseBoard } from "@/components/r2";
import { getPublicCms } from "@/lib/cms/public";

/** House scoreboard: starting points plus what published posts have earned. */
export default async function HouseLive() {
  const { voices } = await getPublicCms();
  return <HouseBoard houses={voices.houses} />;
}
