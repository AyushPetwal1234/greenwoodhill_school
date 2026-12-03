import { getJson } from "@/lib/demo-store";
import { FORMS, type FormKind } from "@/components/shared/forms/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demo inbox" };

type Submission = { ref: string; kind: FormKind; at: string; data: Record<string, unknown> };

async function load(): Promise<Submission[]> {
  const all = await getJson<Submission[]>("submissions.json");
  return Array.isArray(all) ? all : [];
}

const fmt = (v: unknown) => (Array.isArray(v) ? v.join(", ") : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));

/** Local demo inbox: every form submitted on /a, /b or /c lands here. Stands in for the CMS inbox. */
export default async function Inbox() {
  const all = await load();
  const counts = Object.fromEntries((Object.keys(FORMS) as FormKind[]).map((k) => [k, all.filter((s) => s.kind === k).length]));
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 text-[#e8ece9]">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/50">Greenwood Hills School · local demo</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">Form inbox</h1>
      <p className="mt-3 max-w-2xl text-white/65">
        Everything submitted through the forms on the three demo homepages is saved here (in <code className="text-white/85">web/data/submissions.json</code>). In the full build this becomes the
        school&apos;s CMS inbox with email alerts.
      </p>
      <ul className="mt-8 flex flex-wrap gap-2">
        {(Object.keys(FORMS) as FormKind[]).map((k) => (
          <li key={k} className="rounded-full bg-white/8 px-4 py-2 text-sm ring-1 ring-white/12">
            {FORMS[k].title.replace(/^(Begin|Book|Enquire about|Apply to|Join|Send)\s/i, "")} · <b>{counts[k]}</b>
          </li>
        ))}
      </ul>
      {all.length === 0 ? (
        <p className="mt-16 rounded-2xl border border-dashed border-white/20 p-10 text-center text-white/60">
          No submissions yet. Open a direction and try Apply, Book a visit or Enquire now.
        </p>
      ) : (
        <ol className="mt-10 grid gap-4">
          {all.map((s) => (
            <li key={s.ref} className="rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/10">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-lg font-semibold">{FORMS[s.kind]?.eyebrow ?? s.kind}</p>
                <p className="font-mono text-xs text-white/55">
                  {s.ref} · {new Date(s.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
                {Object.entries(s.data)
                  .filter(([k]) => !k.startsWith("_"))
                  .map(([k, v]) => (
                    <div key={k} className="flex gap-3 text-sm">
                      <dt className="min-w-36 text-white/50">{k}</dt>
                      <dd className="break-words">{fmt(v)}</dd>
                    </div>
                  ))}
              </dl>
              {typeof s.data._direction === "string" && s.data._direction && <p className="mt-3 font-mono text-[11px] text-white/40">From direction {s.data._direction}</p>}
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
