"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "./ui";

export default function LoginForm() {
  const router = useRouter();
  const [user, setUser] = useState("");
  const [pw, setPw] = useState("");
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: user, password: pw, remember }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? "Could not sign in");
      router.replace("/admin");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not sign in");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} noValidate>
      <div>
        <h1>Staff sign-in</h1>
        <p style={{ color: "var(--mut)", marginTop: 4 }}>Greenwood Hills School, Dehradun · website admin</p>
      </div>
      {err && <p className="adm-err" role="alert">{err}</p>}
      <Field label="Username">
        <input type="text" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus required />
      </Field>
      <Field label="Password">
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
      </Field>
      <label className="adm-check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in on this device
      </label>
      <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <p style={{ color: "var(--mut)", fontSize: 13 }}>Staff only. Changes you save appear on the school website straight away.</p>
    </form>
  );
}
