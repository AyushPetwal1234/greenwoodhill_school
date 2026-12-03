import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { demoTeacher } from "@/content/teacher-demo";
import { ALL_PUPILS } from "@/content/lms-demo";
import type { Theme } from "@/components/student/themes";
import { subjectStyle } from "@/components/student/subjects";
import { STATUS_LABEL, courseProgress, isLate, quizMax, scoreAttempt, subStatus } from "@/lib/lms/grade";
import type { Course, LmsState } from "@/lib/lms/types";
import LmsShell, { type Tab } from "../Shell";
import Discussion from "../Discussion";
import Md from "../md";
import { KindIcon } from "../teacher/Materials";
import { fmtDate, fmtDateTime, kb, relDays } from "../util";
import SubmitWork from "./SubmitWork";
import TakeQuiz from "./TakeQuiz";

type Ctx = { theme: Theme; s: LmsState; now: number; base: string; me: string; cls: string; first: string };
type Section = "materials" | "work" | "discussion";

const myCourses = (ctx: Ctx) => ctx.s.courses.filter((c) => c.cls === ctx.cls);

function workCounts(ctx: Ctx, c: Course) {
  const { s, now, me } = ctx;
  const asg = s.assignments.filter((a) => a.courseId === c.id && a.published);
  const todo = asg.filter((a) => {
    const st = subStatus(a, s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === me), now);
    return st === "open" || st === "missing";
  }).length;
  const quizzes = s.quizzes.filter((q) => q.courseId === c.id && q.published && Date.parse(q.closes) > now && !s.attempts.some((t) => t.quizId === q.id && t.pupilId === me)).length;
  return { todo, quizzes };
}

function tabs(ctx: Ctx, c: Course, on: Section): Tab[] {
  const u = `${ctx.base}/classes/${c.id}`;
  const w = workCounts(ctx, c);
  return [
    { href: u, label: "Materials", on: on === "materials" },
    { href: `${u}/work`, label: "Assignments & quizzes", count: w.todo + w.quizzes || undefined, on: on === "work" },
    { href: `${u}/discussion`, label: "Discussion", on: on === "discussion" },
  ];
}

function Frame(props: { ctx: Ctx; c?: Course; on?: Section; kicker: string; title: string; em?: string; lede?: React.ReactNode; extra?: { href: string; label: string }; children: React.ReactNode }) {
  const { ctx, c } = props;
  const crumbs = [
    { href: ctx.base, label: "Dashboard" },
    { href: `${ctx.base}/classes`, label: "My classes" },
  ];
  if (c) crumbs.push({ href: `${ctx.base}/classes/${c.id}`, label: c.subject });
  if (props.extra) crumbs.push(props.extra);
  return (
    <LmsShell theme={ctx.theme} role="student" kicker={props.kicker} title={props.title} em={props.em} lede={props.lede} crumbs={crumbs} tabs={c && props.on ? tabs(ctx, c, props.on) : undefined}>
      {props.children}
    </LmsShell>
  );
}

/* ───────── /student/classes ───────── */
export function StudentClasses(ctx: Ctx) {
  const { s, base } = ctx;
  return (
    <Frame ctx={ctx} kicker={`Class ${ctx.cls} · Session 2026–27`} title="My" em="classes" lede="Notes, links and files from your teachers, work to hand in, quizzes, and your class discussion.">
      <ul className="lx-classes">
        {myCourses(ctx).map((c, i) => {
          const pr = courseProgress(s, c);
          const cur = c.chapters.find((x) => x.id === pr.current);
          const w = workCounts(ctx, c);
          const R = 52, C = 2 * Math.PI * R;
          return (
            <li key={c.id} className="sx-tile lx-class" style={{ ...subjectStyle(c.subject), "--i": i } as React.CSSProperties}>
              <div className="lx-class__ring" role="img" aria-label={`${pr.covered} of ${pr.total} chapters covered`}>
                <svg viewBox="0 0 120 120" aria-hidden>
                  <circle cx="60" cy="60" r={R} className="lx-ring__bg" />
                  <circle cx="60" cy="60" r={R} className="lx-ring__fg" strokeDasharray={`${(C * pr.pct).toFixed(1)} ${C.toFixed(1)}`} />
                </svg>
                <span>
                  {pr.covered}
                  <small>/{pr.total}</small>
                </span>
              </div>
              <div className="lx-class__body">
                <p className="sx-tile__k">
                  {demoTeacher.short} · {c.room}
                </p>
                <h2 className="lx-class__t">
                  <Link href={`${base}/classes/${c.id}`} className="lx-stretch">
                    {c.subject}
                  </Link>
                </h2>
                <p className="lx-class__now">{cur ? `In class now: Ch ${cur.n}, ${cur.title}` : "Between chapters"}</p>
                <ul className="lx-class__facts">
                  <li>
                    <b>{w.todo}</b> to hand in
                  </li>
                  <li>
                    <b>{w.quizzes}</b> quiz{w.quizzes === 1 ? "" : "zes"} to take
                  </li>
                </ul>
              </div>
            </li>
          );
        })}
        <li className="sx-tile lx-class lx-class--soon">
          <div className="lx-class__body">
            <p className="sx-tile__k">Other subjects</p>
            <p className="lx-class__now">English, Hindi, Mathematics, Physics, Biology, History & Civics, Geography and Computer Applications appear here when their teachers start using the classroom.</p>
          </div>
        </li>
      </ul>
    </Frame>
  );
}

/* ───────── /student/classes/:id ───────── */
export function StudentMaterials(ctx: Ctx & { c: Course }) {
  const { s, c } = ctx;
  const pr = courseProgress(s, c);
  const mats = s.materials.filter((m) => m.courseId === c.id && m.published);
  const chapters = c.chapters.filter((ch) => mats.some((m) => m.chapterId === ch.id) || ch.id === pr.current);
  // Current chapter first, then the others in book order.
  chapters.sort((a, b) => Number(b.id === pr.current) - Number(a.id === pr.current) || a.n - b.n);
  return (
    <Frame ctx={ctx} c={c} on="materials" kicker={`${c.cls} · ${demoTeacher.short} · ${c.book}`} title={c.subject} lede={`${pr.covered} of ${pr.total} chapters covered so far.`}>
      <span className="lx-progress lx-progress--wide" style={{ "--p": pr.pct.toFixed(3) } as React.CSSProperties} aria-hidden>
        <span />
      </span>
      <div className="lx-chapters-s">
        {chapters.map((ch, i) => {
          const items = mats.filter((m) => m.chapterId === ch.id).sort((a, b) => a.order - b.order);
          return (
            <section key={ch.id} className={clsx("sx-tile lx-chs", ch.id === pr.current && "is-now")} style={{ "--i": i } as React.CSSProperties} aria-labelledby={`ch-${ch.id}`}>
              <h2 id={`ch-${ch.id}`} className="lx-h">
                <span className="sx-tile__k">
                  Chapter {ch.n}
                  {ch.id === pr.current ? " · in class now" : ""}
                </span>
                <span className="sx-tile__t">{ch.title}</span>
              </h2>
              {items.length ? (
                <ul className="lx-list lx-list--read">
                  {items.map((m) => (
                    <li key={m.id} className="lx-item">
                      <KindIcon kind={m.kind} />
                      <div className="lx-item__body">
                        <p className="lx-item__title">{m.title}</p>
                        {m.kind === "note" && m.body && (
                          <details className="lx-item__note" open={ch.id === pr.current && items.indexOf(m) <= 1}>
                            <summary>Read note</summary>
                            <Md text={m.body} />
                          </details>
                        )}
                        {(m.kind === "link" || m.kind === "video") && m.url && (
                          <a className="sx-link" href={m.url} target="_blank" rel="noopener noreferrer">
                            {m.kind === "video" ? "Watch" : "Open"}
                            <span className="sp-sr"> {m.title} (opens in a new tab)</span>
                          </a>
                        )}
                        {m.kind === "file" && m.file && (m.placeholder ? <p className="lx-item__meta">Sample file: not attached in this demo</p> : (
                          <a className="sx-link" href={`/api/lms/file/${m.file.id}`} target="_blank" rel="noopener noreferrer">
                            {m.file.name} · {kb(m.file.size)}
                          </a>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="lx-empty">Your teacher hasn&rsquo;t posted anything for this chapter yet.</p>
              )}
            </section>
          );
        })}
      </div>
    </Frame>
  );
}

/* ───────── /student/classes/:id/work ───────── */
export function StudentWork(ctx: Ctx & { c: Course }) {
  const { s, c, now, base, me } = ctx;
  const asg = s.assignments.filter((a) => a.courseId === c.id && a.published).sort((a, b) => Date.parse(b.due) - Date.parse(a.due));
  const qz = s.quizzes.filter((q) => q.courseId === c.id && q.published).sort((a, b) => Date.parse(b.closes) - Date.parse(a.closes));
  return (
    <Frame ctx={ctx} c={c} on="work" kicker={`${c.cls} · ${demoTeacher.short}`} title="Assignments" em="& quizzes" lede="What's due, what you've handed in, and what's come back with marks.">
      <div className="lx-work">
        <section aria-labelledby="w-a">
          <h2 id="w-a" className="lx-sub">
            Assignments
          </h2>
          <ul className="lx-cards">
            {asg.map((a, i) => {
              const sub = s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === me);
              const st = subStatus(a, sub, now);
              return (
                <li key={a.id} className={clsx("sx-tile lx-card", `is-${st}`)} style={{ "--i": i } as React.CSSProperties}>
                  <p className="sx-tile__k">
                    {a.maxMarks} marks · due {fmtDate(a.due, { weekday: "short", day: "numeric", month: "short" })}
                  </p>
                  <h3 className="lx-card__t">
                    <Link className="lx-stretch" href={`${base}/classes/${c.id}/assignments/${a.id}`}>
                      {a.title}
                    </Link>
                  </h3>
                  <p className="lx-card__st">
                    <span className={`lx-st is-${st}`}>{st === "open" ? `Due ${relDays(a.due, now)}` : STATUS_LABEL[st]}</span>
                    {st === "returned" && sub?.marks !== undefined && (
                      <b>
                        {sub.marks}/{a.maxMarks}
                      </b>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-labelledby="w-q">
          <h2 id="w-q" className="lx-sub">
            Quizzes
          </h2>
          <ul className="lx-cards">
            {qz.map((q, i) => {
              const t = s.attempts.find((x) => x.quizId === q.id && x.pupilId === me);
              const open = Date.parse(q.closes) > now;
              const sc = t ? scoreAttempt(q, t) : null;
              return (
                <li key={q.id} className={clsx("sx-tile lx-card", !t && open && "is-open")} style={{ "--i": i } as React.CSSProperties}>
                  <p className="sx-tile__k">
                    {q.questions.length} questions · {q.timeLimit ? `${q.timeLimit} min` : "untimed"}
                  </p>
                  <h3 className="lx-card__t">
                    <Link className="lx-stretch" href={`${base}/classes/${c.id}/quizzes/${q.id}`}>
                      {q.title}
                    </Link>
                  </h3>
                  <p className="lx-card__st">
                    {sc ? (
                      <>
                        <span className="lx-st is-returned">Done</span>
                        <b>
                          {sc.score}/{sc.max}
                        </b>
                        {sc.pending > 0 && <small>+ short answers being marked</small>}
                      </>
                    ) : open ? (
                      <span className="lx-st is-open">Open · closes {relDays(q.closes, now)}</span>
                    ) : (
                      <span className="lx-st is-missing">Missed</span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Frame>
  );
}

/* ───────── /student/classes/:id/assignments/:aid ───────── */
export function StudentAssignment(ctx: Ctx & { c: Course; id: string }) {
  const { s, c, now, base, me } = ctx;
  const a = s.assignments.find((x) => x.id === ctx.id && x.courseId === c.id && x.published);
  if (!a) notFound();
  const sub = s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === me);
  const st = subStatus(a, sub, now);
  const mats = s.materials.filter((m) => a.materialIds.includes(m.id) && m.published);
  return (
    <Frame ctx={ctx} c={c} on="work" extra={{ href: `${base}/classes/${c.id}/assignments/${a.id}`, label: a.title }} kicker={`Due ${fmtDateTime(a.due)} · ${a.maxMarks} marks`} title={a.title}>
      <div className="lx-two">
        <section className="sx-tile" aria-labelledby="as-i">
          <h2 id="as-i" className="lx-h">
            <span className="sx-tile__k">From {demoTeacher.short}</span>
            <span className="sx-tile__t">Instructions</span>
          </h2>
          <p className="lx-instr">{a.instructions}</p>
          {mats.length > 0 && (
            <ul className="lx-att">
              {mats.map((m) => (
                <li key={m.id}>
                  <KindIcon kind={m.kind} /> {m.title}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={clsx("sx-tile lx-mywork", `is-${st}`)} aria-labelledby="as-w">
          <h2 id="as-w" className="lx-h">
            <span className="sx-tile__k">
              <span className={`lx-st is-${st}`}>{st === "open" ? `Due ${relDays(a.due, now)}` : STATUS_LABEL[st]}</span>
              {sub && isLate(a, sub) && st !== "late" && " · handed in late"}
            </span>
            <span className="sx-tile__t">Your work</span>
          </h2>
          {st === "returned" && sub ? (
            <>
              <p className="lx-big">
                {sub.marks}
                <small>/{a.maxMarks}</small>
              </p>
              {sub.comment && (
                <blockquote className="lx-comment">
                  <p>{sub.comment}</p>
                  <cite>{demoTeacher.short}</cite>
                </blockquote>
              )}
              <details className="lx-item__note">
                <summary>What you handed in</summary>
                <p className="lx-answer">{sub.text}</p>
              </details>
            </>
          ) : (
            <>
              {sub && <p className="lx-item__meta">Handed in {fmtDateTime(sub.at)}. You can update it until it&rsquo;s marked.</p>}
              <SubmitWork assignmentId={a.id} existing={sub ? { text: sub.text, fileName: sub.file?.name } : undefined} />
            </>
          )}
        </section>
      </div>
    </Frame>
  );
}

/* ───────── /student/classes/:id/quizzes/:qid ───────── */
export function StudentQuiz(ctx: Ctx & { c: Course; id: string }) {
  const { s, c, now, base, me } = ctx;
  const q = s.quizzes.find((x) => x.id === ctx.id && x.courseId === c.id && x.published);
  if (!q) notFound();
  const t = s.attempts.find((x) => x.quizId === q.id && x.pupilId === me);
  const open = Date.parse(q.closes) > now;
  return (
    <Frame ctx={ctx} c={c} on="work" extra={{ href: `${base}/classes/${c.id}/quizzes/${q.id}`, label: q.title }} kicker={`${q.questions.length} questions · ${quizMax(q)} marks · closes ${fmtDateTime(q.closes)}`} title={q.title}>
      {t ? (
        <QuizResult ctx={ctx} quizId={q.id} />
      ) : open ? (
        <section className="sx-tile lx-quizbox">
          <TakeQuiz quizId={q.id} title={q.title} timeLimit={q.timeLimit} questions={q.questions.map((x) => ({ kind: x.kind, text: x.text, options: x.kind === "mcq" ? x.options : undefined, marks: x.marks }))} />
        </section>
      ) : (
        <section className="sx-tile">
          <p className="lx-empty">This quiz closed on {fmtDate(q.closes)}.</p>
        </section>
      )}
    </Frame>
  );
}

function QuizResult({ ctx, quizId }: { ctx: Ctx; quizId: string }) {
  const q = ctx.s.quizzes.find((x) => x.id === quizId)!;
  const t = ctx.s.attempts.find((x) => x.quizId === q.id && x.pupilId === ctx.me)!;
  const sc = scoreAttempt(q, t);
  const showAnswers = Date.parse(q.closes) < ctx.now;
  return (
    <div className="lx-two">
      <section className="sx-tile lx-res__sum">
        <p className="lx-big">
          {sc.score}
          <small>/{sc.max}</small>
        </p>
        <p className="lx-res__n">
          Handed in {fmtDateTime(t.at)} · {Math.floor(t.seconds / 60)}m {t.seconds % 60}s
        </p>
        {sc.pending > 0 && <p className="lx-item__meta">Your teacher is still marking {sc.pending} short answer{sc.pending > 1 ? "s" : ""}.</p>}
        {!showAnswers && <p className="lx-item__meta">Correct answers show after the quiz closes on {fmtDate(q.closes)}.</p>}
      </section>
      <section className="sx-tile" aria-label="Your answers">
        <ol className="lx-review">
          {q.questions.map((x, i) => {
            const a = t.answers[i];
            const r = sc.right[i];
            const yours = x.kind === "mcq" ? (typeof a === "number" ? x.options[a] : "No answer") : x.kind === "tf" ? (typeof a === "boolean" ? (a ? "True" : "False") : "No answer") : String(a ?? "") || "No answer";
            return (
              <li key={x.id} className={clsx(r === true && "is-right", r === false && "is-wrong", r === null && "is-pending")}>
                <p className="lx-review__q">
                  <span>Q{i + 1}</span> {x.text}
                </p>
                <p className="lx-review__a">
                  You: {yours} {r === true ? "✓" : r === false ? "✗" : "· being marked"}
                </p>
                {showAnswers && r === false && x.kind !== "short" && <p className="lx-review__c">Answer: {x.kind === "mcq" ? x.options[x.answer] : x.answer ? "True" : "False"}</p>}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/* ───────── /student/classes/:id/discussion ───────── */
export function StudentDiscussion(ctx: Ctx & { c: Course }) {
  const { s, c, me } = ctx;
  const names = Object.fromEntries(ALL_PUPILS.filter((p) => p.cls === c.cls).map((p) => [p.id, p.name]));
  return (
    <Frame ctx={ctx} c={c} on="discussion" kicker={`${c.cls} · class feed`} title="Discussion" lede="Ask a question, share what you found, and read your teacher's announcements.">
      <Discussion courseId={c.id} posts={s.posts.filter((p) => p.courseId === c.id)} names={names} me={me} teacherName={demoTeacher.short} />
    </Frame>
  );
}

/** Route the student LMS path (after /{theme}/student). */
export function studentLmsView(ctx: Ctx, path: string[]) {
  const [p0, cid, sub, id, ...rest] = path;
  if (p0 !== "classes" || rest.length) notFound();
  if (!cid) return <StudentClasses {...ctx} />;
  const c = myCourses(ctx).find((x) => x.id === cid);
  if (!c) notFound();
  if (!sub) return <StudentMaterials {...ctx} c={c} />;
  if (sub === "work" && !id) return <StudentWork {...ctx} c={c} />;
  if (sub === "discussion" && !id) return <StudentDiscussion {...ctx} c={c} />;
  if (sub === "assignments" && id) return <StudentAssignment {...ctx} c={c} id={id} />;
  if (sub === "quizzes" && id) return <StudentQuiz {...ctx} c={c} id={id} />;
  notFound();
}
