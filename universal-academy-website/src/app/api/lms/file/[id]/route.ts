import { teacherId } from "@/components/teacher/server/session";
import { getSession } from "@/components/student/server/session";
import { readUpload } from "@/lib/lms/store";

/** Uploaded LMS files (materials and submissions). Signed-in teacher or pupil only. */
export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const [{ id }, t, s] = await Promise.all([ctx.params, teacherId(), getSession()]);
  if (!t && !s) return new Response("Sign in to open this file.", { status: 401 });
  const f = await readUpload(id);
  if (!f) return new Response("File not found.", { status: 404 });
  const inline = f.meta.type === "application/pdf" || f.meta.type.startsWith("image/") || f.meta.type === "text/plain";
  return new Response(new Uint8Array(f.data), {
    headers: {
      "content-type": f.meta.type,
      "content-length": String(f.data.length),
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${f.meta.name.replace(/"/g, "")}"`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}
