import { adminUser } from "@/lib/cms/auth";
import { getDoc, kindOf, readBytes } from "@/lib/cms/documents";

/** Public file route for uploaded documents: /files/<id>/<safe-name>. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const base = { "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" };

export async function GET(req: Request, { params }: { params: Promise<{ id: string; name: string }> }) {
  const { id } = await params;
  const doc = /^[a-z0-9_-]{1,40}$/i.test(id) ? await getDoc(id) : null;
  if (!doc || (!doc.visible && !(await adminUser()))) return new Response("Not found", { status: 404, headers: base });
  if (doc.href) return new Response(null, { status: 307, headers: { ...base, Location: doc.href } });
  const kind = kindOf(doc.ext);
  if (!kind) return new Response("Not found", { status: 404, headers: base });
  const etag = `"${doc.id}-${doc.ver}"`;
  const cache = doc.visible ? "public, max-age=0, must-revalidate" : "private, no-store";
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ...base, ETag: etag, "Cache-Control": cache } });
  const bytes = await readBytes(doc);
  if (!bytes) return new Response("File missing", { status: 404, headers: base });
  return new Response(bytes as BodyInit, {
    headers: {
      ...base,
      "Content-Type": kind.mime,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${kind.inline ? "inline" : "attachment"}; filename="${doc.filename.replace(/[^\w.-]/g, "_")}"`,
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      ETag: etag,
      "Cache-Control": cache,
    },
  });
}
