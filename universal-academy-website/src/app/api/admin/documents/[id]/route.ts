import { guard, jsonBody, HttpError, uploadAllowed } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { checkFile, deleteDoc, getDoc, patchDoc, replaceDoc, usageOf, validateMeta } from "@/lib/cms/documents";
import { Invalid, idParam } from "@/lib/cms/validate";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const id = idParam((await params).id);
    const cur = await getDoc(id);
    if (!cur) throw new Invalid("Document not found");
    const b = await jsonBody(req);
    const meta = validateMeta({ title: b.title ?? cur.title, category: b.category ?? cur.category, cls: b.cls ?? cur.cls, visible: b.visible ?? cur.visible });
    const doc = await patchDoc(id, meta);
    await logActivity(user.name, "edited document", doc.title);
    return { document: doc };
  });

export const PUT = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const id = idParam((await params).id);
    if (!uploadAllowed(user.id)) throw new HttpError(429, "Too many uploads. Please wait a few minutes.");
    const f = (await req.formData()).get("file");
    if (!(f instanceof File)) throw new Invalid("Choose a file", "file");
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = checkFile(bytes, f.name);
    const doc = await replaceDoc(id, bytes, kind, user.name);
    await logActivity(user.name, "replaced file of", doc.title);
    return { document: doc };
  });

export const DELETE = (req: Request, { params }: Ctx) =>
  guard(req, async (user) => {
    const id = idParam((await params).id);
    const used = await usageOf(id);
    const doc = await deleteDoc(id);
    await logActivity(user.name, "deleted document", doc.title);
    return { ok: true, wasUsedIn: used };
  });
