import { NextResponse } from "next/server";
import { getJson, putJson } from "@/lib/demo-store";
import { FORMS, validateField, type FormKind } from "@/components/shared/forms/config";

/**
 * Local demo inbox. Submissions are appended to web/data/submissions.json (git-ignored; on Cloudflare a D1 row,
 * see src/lib/demo-store.ts — there GET is behind the inbox password).
 * In the real build this becomes a Payload CMS collection with email notifications.
 */
export const runtime = "nodejs";

const FILE = "submissions.json";

type Submission = { ref: string; kind: FormKind; at: string; data: Record<string, unknown> };

async function readAll(): Promise<Submission[]> {
  const all = await getJson<Submission[]>(FILE);
  return Array.isArray(all) ? all : [];
}

// Serialise writes so two quick submissions can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();

export async function POST(req: Request) {
  let body: { kind?: string; data?: Record<string, unknown>; direction?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const def = body.kind && FORMS[body.kind as FormKind];
  if (!def || !body.data || typeof body.data !== "object") return NextResponse.json({ error: "Unknown form" }, { status: 400 });

  const errors: Record<string, string> = {};
  const clean: Record<string, unknown> = {};
  for (const step of def.steps)
    for (const f of step.fields) {
      const v = body.data[f.name];
      const err = validateField(f, v);
      if (err) errors[f.name] = err;
      else if (v !== undefined && v !== "") clean[f.name] = Array.isArray(v) ? v.map(String).slice(0, 12) : typeof v === "boolean" ? v : String(v).slice(0, 2000);
    }
  if (Object.keys(errors).length) return NextResponse.json({ error: "Please check the highlighted fields", errors }, { status: 422 });

  const result = (queue = queue.then(async () => {
    const all = await readAll();
    const d = new Date();
    const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const n = all.filter((s) => s.kind === def.id).length + 1;
    const ref = `GHS-${def.id.slice(0, 3).toUpperCase()}-${stamp}-${String(n).padStart(3, "0")}`;
    const entry: Submission = { ref, kind: def.id, at: d.toISOString(), data: { ...clean, _direction: body.direction ?? "" } };
    await putJson(FILE, [entry, ...all]);
    return entry;
  }));
  const entry = (await result) as Submission;
  return NextResponse.json({ ok: true, ref: entry.ref, at: entry.at });
}

export async function GET() {
  return NextResponse.json(await readAll());
}
