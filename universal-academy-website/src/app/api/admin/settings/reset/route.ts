import { guard } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { resetDemoData } from "@/lib/cms/reset";

export const runtime = "nodejs";

export const POST = (req: Request) =>
  guard(req, async (user) => {
    await resetDemoData();
    await logActivity(user.name, "reset demo data", "All content restored to the starting set");
  });

