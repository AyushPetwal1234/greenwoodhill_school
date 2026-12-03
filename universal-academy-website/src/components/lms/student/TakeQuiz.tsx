"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import clsx from "clsx";
import { submitQuiz } from "@/lib/lms/actions";
import type { Answer } from "@/lib/lms/types";

export type QuizQ = { kind: "mcq" | "tf" | "short"; text: string; options?: string[]; marks: number };

/**
 * Take a quiz one question at a time with progress dots and an optional countdown. When time runs out the
 * answers so far are handed in. The correct answers never reach the browser (only the questions do).
 */
export default function TakeQuiz({ quizId, title, questions, timeLimit }: { quizId: string; title: string; questions: QuizQ[]; timeLimit: number | null }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Answer[]>(() => questions.map(() => null));
  const [left, setLeft] = useState((timeLimit ?? 0) * 60);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const t0 = useRef(0);
  const sent = useRef(false);
  const ansRef = useRef(ans);
  useEffect(() => {
    ansRef.current = ans;
  }, [ans]);

  function send(final: Answer[]) {
    if (sent.current) return;
    sent.current = true;
    start(async () => {
      const r = await submitQuiz(quizId, final, (Date.now() - t0.current) / 1000);
      if (!r.ok) {
        sent.current = false;
        setErr(r.error);
      }
    });
  }

  useEffect(() => {
    if (!started || !timeLimit) return;
    const id = window.setInterval(() => {
      const l = Math.max(0, timeLimit * 60 - Math.floor((Date.now() - t0.current) / 1000));
      setLeft(l);
      if (l === 0) {
        window.clearInterval(id);
        send(ansRef.current);
      }
    }, 500);
    return () => window.clearInterval(id);
  });

  if (!started)
    return (
      <div className="lx-take lx-take--start">
        <p className="lx-take__k">
          {questions.length} questions · {questions.reduce((s, q) => s + q.marks, 0)} marks · {timeLimit ? `${timeLimit} minutes` : "no time limit"}
        </p>
        <p>One go only. Multiple-choice and true/false answers are marked straight away; your teacher marks short answers.</p>
        <button
          type="button"
          className="sx-btn sx-btn--solid"
          onClick={() => {
            t0.current = Date.now();
            setStarted(true);
          }}
        >
          Start {title}
        </button>
      </div>
    );

  const q = questions[i];
  const set = (v: Answer) => setAns((a) => a.map((x, k) => (k === i ? v : x)));
  const answered = ans.filter((a) => a !== null && a !== "").length;
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="lx-take">
      <div className="lx-take__bar">
        <ol className="lx-take__dots" aria-label="Questions">
          {questions.map((_, k) => (
            <li key={k}>
              <button type="button" className={clsx(k === i && "is-on", ans[k] !== null && ans[k] !== "" && "is-done")} onClick={() => setI(k)} aria-label={`Question ${k + 1}${ans[k] !== null && ans[k] !== "" ? ", answered" : ""}`} aria-current={k === i ? "step" : undefined}>
                {k + 1}
              </button>
            </li>
          ))}
        </ol>
        {timeLimit && (
          <p className={clsx("lx-take__time", left < 60 && "is-low")} role="timer" aria-live={left < 60 ? "polite" : "off"}>
            {mm}:{ss}
          </p>
        )}
      </div>

      <fieldset className="lx-take__q" key={i}>
        <legend>
          <span className="lx-take__n">
            Question {i + 1} of {questions.length} · {q.marks} mark{q.marks > 1 ? "s" : ""}
          </span>
          <span className="lx-take__text">{q.text}</span>
        </legend>
        {q.kind === "mcq" &&
          q.options!.map((o, k) => (
            <label key={k} className={clsx("lx-choice", ans[i] === k && "is-on")}>
              <input type="radio" name={`q${i}`} checked={ans[i] === k} onChange={() => set(k)} />
              <span className="lx-choice__l" aria-hidden>
                {String.fromCharCode(65 + k)}
              </span>
              <span>{o}</span>
            </label>
          ))}
        {q.kind === "tf" &&
          [true, false].map((v) => (
            <label key={String(v)} className={clsx("lx-choice", ans[i] === v && "is-on")}>
              <input type="radio" name={`q${i}`} checked={ans[i] === v} onChange={() => set(v)} />
              <span className="lx-choice__l" aria-hidden>
                {v ? "T" : "F"}
              </span>
              <span>{v ? "True" : "False"}</span>
            </label>
          ))}
        {q.kind === "short" && (
          <label className="tp-f">
            <span className="sp-sr">Your answer</span>
            <textarea value={typeof ans[i] === "string" ? (ans[i] as string) : ""} onChange={(e) => set(e.target.value)} rows={3} maxLength={600} placeholder="Your answer" />
          </label>
        )}
      </fieldset>

      <div className="tp-form__end">
        <button type="button" className="sx-btn" onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0}>
          Back
        </button>
        {i < questions.length - 1 ? (
          <button type="button" className="sx-btn sx-btn--solid" onClick={() => setI((k) => k + 1)}>
            Next
          </button>
        ) : (
          <button type="button" className="sx-btn sx-btn--solid" onClick={() => send(ans)} disabled={pending}>
            {pending ? "Handing in…" : `Hand in (${answered}/${questions.length} answered)`}
          </button>
        )}
        <p className="tp-msg" role="alert">
          {err}
        </p>
      </div>
    </div>
  );
}
