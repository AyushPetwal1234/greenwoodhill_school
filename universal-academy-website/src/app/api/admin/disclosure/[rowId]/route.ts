import { guard, jsonBody } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { resetRow, saveRow } from "@/lib/cms/disclosure";
import { idParam } from "@/lib/cms/validate";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ rowId: string }> };

export const PUT = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const id = idParam((await params).rowId);
    const o = await saveRow(id, await jsonBody(req), user.name);
    await logActivity(user.name, o.confirmed ? "confirmed disclosure row" : "edited disclosure row", id.toUpperCase());
    return { override: o };
  });

export const DELETE = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const id = idParam((await params).rowId);
    await resetRow(id);
    await logActivity(user.name, "reset disclosure row", id.toUpperCase());
  });
