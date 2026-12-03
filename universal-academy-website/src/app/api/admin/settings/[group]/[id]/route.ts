import { guard, jsonBody } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { saveSetting } from "@/lib/cms/settings";
import { idParam } from "@/lib/cms/validate";

export const runtime = "nodejs";

export const PUT = (req: Request, { params }: { params: Promise<{ group: string; id: string }> }) =>
  guard(req, async (user) => {
    const { group, id } = await params;
    const o = await saveSetting(group, idParam(id), await jsonBody(req), user.name);
    await logActivity(user.name, o.confirmed ? "confirmed setting" : "changed setting", `${group}/${id}`);
    return { override: o };
  });
