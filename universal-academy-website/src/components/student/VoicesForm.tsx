"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const TOPICS = [["writing", "Writing"], ["science", "Science"], ["sport", "Sport"], ["art", "Art"], ["trip", "Trips"]];
const words = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

export default function VoicesForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("writing");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = words(body);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (n < 80) return setErr(`Write at least 80 words. You have ${n}.`);
    setBusy(true);
    try {
      const res = await fetch("/api/student/voices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, category, body }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "Could not send");
      setDone(true);
      setTitle("");
      setBody("");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 16 }} noValidate>
      {done && <p role="status" style={{ padding: "12px 14px", borderRadius: 12, background: "color-mix(in srgb, var(--sp-ok) 16%, transparent)", fontWeight: 600 }}>Sent. Your teacher will read it soon.</p>}
      {err && <p role="alert" style={{ color: "var(--sp-bad)", fontWeight: 600 }}>{err}</p>}
      <label className="sp-field"><span className="sp-field__label">Title</span><input className="sp-input" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label className="sp-field"><span className="sp-field__label">Topic</span><select className="sp-input" value={category} onChange={(e) => setCategory(e.target.value)}>{TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="sp-field"><span className="sp-field__label">Your post</span><textarea className="sp-input" rows={10} value={body} maxLength={4000} onChange={(e) => { setBody(e.target.value); setDone(false); }} style={{ minHeight: 220, padding: 14 }} required /><span className="sp-field__hint" style={{ color: n >= 80 ? "var(--sp-ok)" : undefined }}>{n} words. At least 80 needed.</span></label>
      <button type="submit" className="sp-btn sp-btn--primary" disabled={busy}><span className="sp-btn__in">{busy ? "Sending…" : "Send to my teacher"}</span></button>
    </form>
  );
}
