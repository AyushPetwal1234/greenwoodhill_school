import { guard, jsonBody, HttpError } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { saveEvent, saveNotice } from "@/lib/cms/content";

export const runtime = "nodejs";

export const POST = (req: Request, { params }: { params: Promise<{ kind: string }> }) =>
  guard(req, async (user) => {
    const { kind } = await params;
    const b = await jsonBody(req);
    if (kind === "notices") {
      const n = await saveNotice(null, b, user.name);
      await logActivity(user.name, "created notice", n.title);
      return { item: n };
    }
    if (kind === "events") {
      const e = await saveEvent(null, b, user.name);
      await logActivity(user.name, "created event", e.title);
      return { item: e };
    }
    throw new HttpError(404, "Not found");
  });
