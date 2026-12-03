import { guard, jsonBody, HttpError } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { deleteEvent, deleteNotice, saveEvent, saveNotice } from "@/lib/cms/content";
import { deleteVoice, moderate } from "@/lib/cms/voices";
import { idParam } from "@/lib/cms/validate";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ kind: string; id: string }> };

export const PATCH = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const { kind, id: raw } = await params;
    const id = idParam(raw);
    const b = await jsonBody(req);
    if (kind === "notices") {
      const n = await saveNotice(id, b, user.name);
      await logActivity(user.name, "edited notice", n.title);
      return { item: n };
    }
    if (kind === "events") {
      const e = await saveEvent(id, b, user.name);
      await logActivity(user.name, "edited event", e.title);
      return { item: e };
    }
    if (kind === "voices") {
      const v = await moderate(id, b, user.name);
      await logActivity(user.name, `voices: ${String(b.action)}`, `${v.title} (${v.firstName}, ${v.cls})`);
      return { item: v };
    }
    throw new HttpError(404, "Not found");
  });

export const DELETE = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const { kind, id: raw } = await params;
    const id = idParam(raw);
    if (kind === "notices") await logActivity(user.name, "deleted notice", (await deleteNotice(id)).title);
    else if (kind === "events") await logActivity(user.name, "deleted event", (await deleteEvent(id)).title);
    else if (kind === "voices") await logActivity(user.name, "deleted voices post", (await deleteVoice(id)).title);
    else throw new HttpError(404, "Not found");
    return { ok: true };
  });
