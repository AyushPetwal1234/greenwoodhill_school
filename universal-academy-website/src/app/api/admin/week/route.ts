import { guard, jsonBody } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { saveWeek } from "@/lib/cms/content";

export const runtime = "nodejs";

export const PUT = (req: Request) =>
  guard(req, async (user) => {
    const w = await saveWeek(await jsonBody(req), user.name);
    await logActivity(user.name, "updated this week at school", `Week ${w.week}`);
    return { week: w };
  });
