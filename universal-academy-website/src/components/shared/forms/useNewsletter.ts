"use client";

import { useState } from "react";

/**
 * Inline "Stay connected" sign-up. Posts to /api/forms (kind "newsletter"), which saves to the local inbox.
 * Each direction draws its own UI; this only holds the state.
 *
 *   const n = useNewsletter("a");
 *   <form onSubmit={n.submit}> <input value={n.email} onChange={(e) => n.setEmail(e.target.value)} aria-invalid={!!n.error} />
 *   n.state: "idle" | "sending" | "done" | "error"; n.error: string | null; n.ref: reference once saved
 */
export function useNewsletter(direction: string) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);

  async function submit(e?: { preventDefault(): void }) {
    e?.preventDefault();
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
      setError(v ? "Enter a valid email" : "Enter your email");
      setState("error");
      return;
    }
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "newsletter", data: { email: v }, direction }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.errors?.email ?? json?.error ?? "Could not subscribe");
      setRef(json.ref);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not subscribe");
      setState("error");
    }
  }

  return {
    email,
    setEmail: (v: string) => {
      setEmail(v);
      if (state === "error") {
        setState("idle");
        setError(null);
      }
    },
    state,
    error,
    ref,
    submit,
    reset: () => {
      setEmail("");
      setState("idle");
      setError(null);
      setRef(null);
    },
  };
}
