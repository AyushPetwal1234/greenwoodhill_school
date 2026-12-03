import Link from "next/link";
import { DEMO_STUDENT_ID } from "@/content/student-demo";
import { myVoices } from "@/lib/cms/voices";
import VoicesForm from "./VoicesForm";

const LABEL = { pending: "Waiting for your teacher", published: "Published", returned: "Sent back to you" } as const;

/** "Write for Student Voices": the signed-in student's form and the status of what they already sent. */
export default async function VoicesWrite({ base }: { base: string }) {
  const mine = (await myVoices(DEMO_STUDENT_ID)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  return (
    <section className="sp-card" style={{ maxWidth: 760, margin: "0 auto", padding: "clamp(20px,3vw,36px)", display: "grid", gap: 20, borderRadius: 20, background: "var(--sp-card)", color: "var(--sp-card-fg, var(--sp-fg))" }} aria-labelledby="vw-h">
      <div>
        <p style={{ opacity: 0.7, fontSize: 14 }}><Link href={base}>← Dashboard</Link></p>
        <h1 id="vw-h" style={{ fontSize: "clamp(26px,3vw,36px)", margin: "6px 0" }}>Write for Student Voices</h1>
        <p style={{ opacity: 0.8 }}>Share something you wrote, built or noticed. A teacher reads it first. If it is published, your house earns 10 points. Only your first name and class are shown, never a photo.</p>
      </div>
      <VoicesForm />
      {mine.length > 0 && (
        <div>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>What you sent</h2>
          <ul style={{ display: "grid", gap: 10, padding: 0, listStyle: "none" }}>
            {mine.map((v) => (
              <li key={v.id} style={{ padding: "12px 14px", borderRadius: 12, border: "1px solid var(--sp-line, rgba(0,0,0,.15))" }}>
                <b>{v.title}</b>
                <div style={{ opacity: 0.8, fontSize: 14 }}>{LABEL[v.status]}{v.status === "published" && v.awarded.published ? ` · +${v.awarded.published} points for ${v.house} house` : ""}</div>
                {v.status === "returned" && v.editorNote && <div style={{ marginTop: 6, fontSize: 14 }}>Teacher&apos;s note: {v.editorNote}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
