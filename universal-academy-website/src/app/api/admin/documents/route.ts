import { guard, HttpError, uploadAllowed } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { checkFile, createDoc, listDocs, MAX_BYTES, validateMeta } from "@/lib/cms/documents";
import { Invalid } from "@/lib/cms/validate";

export const runtime = "nodejs";

export const GET = (req: Request) => guard(req, async () => ({ documents: await listDocs() }));

export const POST = (req: Request) =>
  guard(req, async (user) => {
    if (!uploadAllowed(user.id)) throw new HttpError(429, "Too many uploads. Please wait a few minutes.");
    const len = Number(req.headers.get("content-length") ?? 0);
    if (len > MAX_BYTES + 64 * 1024) throw new Invalid("That file is over 8 MB", "file");
    const form = await req.formData();
    const f = form.get("file");
    if (!(f instanceof File)) throw new Invalid("Choose a file to upload", "file");
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = checkFile(bytes, f.name);
    const meta = validateMeta({ title: form.get("title") || f.name.replace(/\.[^.]+$/, ""), category: form.get("category") || "other", cls: form.get("cls") ?? "", visible: form.get("visible") ?? "true" });
    const doc = await createDoc(meta, bytes, kind, user.name);
    await logActivity(user.name, "uploaded document", doc.title);
    return { document: doc };
  });
