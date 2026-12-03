import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { demoTeacher } from "@/content/teacher-demo";
import { demoStudent } from "@/content/student-demo";
import { ALL_PUPILS, pupilById } from "@/content/lms-demo";
import type { Theme } from "@/components/student/themes";
import { subjectStyle } from "@/components/student/subjects";
import { courseProgress, gradebook, isLate, quizMax, quizStats, rosterFor, scoreAttempt, subStatus } from "@/lib/lms/grade";
import type { Course, LmsState } from "@/lib/lms/types";
import LmsShell, { type Tab } from "../Shell";
import Discussion from "../Discussion";
import { fmtDate, fmtDateTime, istDate, relDays } from "../util";
import MaterialsBoard from "./Materials";
import NewAssignment from "./NewAssignment";
import Inbox, { type InboxRow } from "./Inbox";
import QuizBuilder from "./QuizBuilder";
import { PublishToggle, ShortMarker, type ShortItem } from "./ShortMarker";
import Gradebook from "./Gradebook";

type Ctx = { theme: Theme; s: LmsState; now: number; base: string };
type Section = "materials" | "assignments" | "quizzes" | "gradebook" | "discussion";

const toMarkIn = (s: LmsState, c: Course) => s.submissions.filter((x) => !x.returnedAt && s.assignments.some((a) => a.id === x.assignmentId && a.courseId === c.id)).length;

function tabs(ctx: Ctx, c: Course, on: Section): Tab[] {
  const u = `${ctx.base}/classes/${c.id}`;
  return [
    { href: u, label: "Materials", on: on === "materials" },
    { href: `${u}/assignments`, label: "Assignments", count: toMarkIn(ctx.s, c) || undefined, on: on === "assignments" },
    { href: `${u}/quizzes`, label: "Quizzes", on: on === "quizzes" },
    { href: `${u}/gradebook`, label: "Gradebook", on: on === "gradebook" },
    { href: `${u}/discussion`, label: "Discussion", count: ctx.s.posts.filter((p) => p.courseId === c.id).length, on: on === "discussion" },
  ];
}

function crumbs(ctx: Ctx, c?: Course, extra?: { href: string; label: string }) {
  const out = [
    { href: ctx.base, label: "Today" },
    { href: `${ctx.base}/classes`, label: "My classes" },
  ];
  if (c) out.push({ href: `${ctx.base}/classes/${c.id}`, label: c.title });
  if (extra) out.push(extra);
  return out;
}

/** The sample pupil's class: for that class the teacher can jump to what pupils see in the same concept. */
const PUPIL_CLASS = `${demoStudent.cls}-${demoStudent.section}`;

function Frame(props: { ctx: Ctx; c?: Course; on?: Section; kicker: string; title: string; em?: string; lede?: React.ReactNode; extra?: { href: string; label: string }; tools?: React.ReactNode; children: React.ReactNode }) {
  const { ctx, c } = props;
  const pupil =
    c && c.cls === PUPIL_CLASS ? (
      <Link className="lx-pupil" href={`/${ctx.theme}/student/classes/${c.id}`} title={`Open ${c.subject} as ${demoStudent.first} (${PUPIL_CLASS}) sees it, in the student portal`}>
        Pupil view →
      </Link>
    ) : null;
  const tools = props.tools || pupil ? (
    <>
      {props.tools}
      {pupil}
    </>
  ) : undefined;
  return (
    <LmsShell theme={ctx.theme} role="teacher" kicker={props.kicker} title={props.title} em={props.em} lede={props.lede} crumbs={crumbs(ctx, c, props.extra)} tabs={c && props.on ? tabs(ctx, c, props.on) : undefined} tools={tools}>
      {props.children}
    </LmsShell>
  );
}

/* ───────── /classes ───────── */
export function ClassesIndex(ctx: Ctx) {
  const { s, now, base } = ctx;
  return (
    <Frame ctx={ctx} kicker={`${demoTeacher.short} · ${demoTeacher.department}`} title="My" em="classes" lede="Every class you teach this session: syllabus covered, work to mark and what's open for pupils.">
      <ul className="lx-classes">
        {s.courses.map((c, i) => {
          const pr = courseProgress(s, c);
          const cur = c.chapters.find((x) => x.id === pr.current);
          const roster = rosterFor(c);
          const asg = s.assignments.filter((a) => a.courseId === c.id);
          const due = asg.filter((a) => Date.parse(a.due) > now).sort((a, b) => Date.parse(a.due) - Date.parse(b.due))[0];
          const open = s.quizzes.filter((q) => q.courseId === c.id && q.published && Date.parse(q.closes) > now);
          const R = 52, C = 2 * Math.PI * R;
          return (
            <li key={c.id} className="sx-tile lx-class" style={{ ...subjectStyle(c.subject), "--i": i } as React.CSSProperties}>
              <div className="lx-class__ring" role="img" aria-label={`${pr.covered} of ${pr.total} chapters covered`}>
                <svg viewBox="0 0 120 120" aria-hidden>
                  <circle cx="60" cy="60" r={R} className="lx-ring__bg" />
                  <circle cx="60" cy="60" r={R} className="lx-ring__fg" strokeDasharray={`${(C * pr.pct).toFixed(1)} ${C.toFixed(1)}`} />
                </svg>
                <span>
                  {Math.round(pr.pct * 100)}
                  <small>%</small>
                </span>
              </div>
              <div className="lx-class__body">
                <p className="sx-tile__k">
                  {c.cls} · {roster.length} pupils · {c.room}
                </p>
                <h2 className="lx-class__t">
                  <Link href={`${base}/classes/${c.id}`} className="lx-stretch">
                    {c.subject}
                  </Link>
                </h2>
                <p className="lx-class__now">{cur ? `Teaching now: Ch ${cur.n}, ${cur.title}` : "Between chapters"}</p>
                <ul className="lx-class__facts">
                  <li>
                    <b>{toMarkIn(s, c)}</b> to mark
                  </li>
                  <li>
                    <b>{open.length}</b> quiz{open.length === 1 ? "" : "zes"} open
                  </li>
                  <li>{due ? <>Next due: {due.title}, {relDays(due.due, now)}</> : "Nothing due"}</li>
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

/* ───────── /classes/:id ───────── */
export function CourseMaterials(ctx: Ctx & { c: Course }) {
  const { s, c } = ctx;
  const pr = s.progress[c.id] ?? { covered: [], current: null };
  return (
    <Frame ctx={ctx} c={c} on="materials" kicker={`${c.cls} · ${c.book}`} title={c.subject} em={c.cls} lede="Tick chapters as you finish them, add notes, links, videos and files, and drag to put them in teaching order. Drafts stay hidden from pupils.">
      <MaterialsBoard courseId={c.id} chapters={c.chapters} covered={pr.covered} current={pr.current} materials={s.materials.filter((m) => m.courseId === c.id)} />
    </Frame>
  );
}

/* ───────── /classes/:id/assignments ───────── */
export function CourseAssignments(ctx: Ctx & { c: Course }) {
  const { s, c, now, base } = ctx;
  const roster = rosterFor(c);
  const list = s.assignments.filter((a) => a.courseId === c.id).sort((a, b) => Date.parse(b.due) - Date.parse(a.due));
  const pr = s.progress[c.id];
  return (
    <Frame ctx={ctx} c={c} on="assignments" kicker={`${c.cls} · ${roster.length} pupils`} title="Assignments" em={c.cls} lede="Set work with a due date and marks, then mark and return it from each assignment's inbox.">
      <div className="lx-actions">
        <NewAssignment courseId={c.id} chapters={c.chapters} current={pr?.current ?? null} materials={s.materials.filter((m) => m.courseId === c.id)} minDate={istDate(now)} defaultDue={istDate(now, 5)} base={`${base}/classes/${c.id}/assignments`} />
      </div>
      <ul className="lx-cards">
        {list.map((a, i) => {
          const subs = roster.map((p) => subStatus(a, s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === p.id), now));
          const n = (k: string) => subs.filter((x) => x === k).length;
          const toMark = n("submitted") + n("late");
          const ch = c.chapters.find((x) => x.id === a.chapterId);
          return (
            <li key={a.id} className="sx-tile lx-card" style={{ "--i": i } as React.CSSProperties}>
              <p className="sx-tile__k">
                {ch ? `Ch ${ch.n} · ` : ""}
                {a.maxMarks} marks {!a.published && "· Draft"}
              </p>
              <h2 className="lx-card__t">
                <Link className="lx-stretch" href={`${base}/classes/${c.id}/assignments/${a.id}`}>
                  {a.title}
                </Link>
              </h2>
              <p className={clsx("lx-card__due", Date.parse(a.due) > now && "is-open")}>
                Due {fmtDate(a.due, { weekday: "short", day: "numeric", month: "short" })} · {relDays(a.due, now)}
              </p>
              <div className="lx-stack" aria-hidden>
                {(["returned", "submitted", "late", "missing", "open"] as const).map((k) => (
                  <span key={k} className={`is-${k === "submitted" || k === "late" ? "mark" : k}`} style={{ flexGrow: n(k) || 0.0001 }} />
                ))}
              </div>
              <p className="lx-card__meta">
                {n("returned")} returned · <b>{toMark} to mark</b> · {n("missing")} missing{n("open") ? ` · ${n("open")} not yet` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

/* ───────── /classes/:id/assignments/:aid ───────── */
export function AssignmentInbox(ctx: Ctx & { c: Course; id: string }) {
  const { s, c, now, base } = ctx;
  const a = s.assignments.find((x) => x.id === ctx.id && x.courseId === c.id);
  if (!a) notFound();
  const rows: InboxRow[] = rosterFor(c).map((p) => {
    const sub = s.submissions.find((x) => x.assignmentId === a.id && x.pupilId === p.id);
    return { pupil: { id: p.id, roll: p.roll, name: p.name }, status: subStatus(a, sub, now), late: isLate(a, sub), sub, reminded: a.reminded[p.id] };
  });
  const mats = s.materials.filter((m) => a.materialIds.includes(m.id));
  return (
    <Frame
      ctx={ctx}
      c={c}
      on="assignments"
      extra={{ href: `${base}/classes/${c.id}/assignments/${a.id}`, label: a.title }}
      kicker={`Due ${fmtDateTime(a.due)} · ${a.maxMarks} marks`}
      title={a.title}
      lede={
        <>
          {a.instructions}
          {mats.length > 0 && <span className="lx-hero__att"> Attached: {mats.map((m) => m.title).join(", ")}.</span>}
        </>
      }
    >
      <Inbox assignment={{ id: a.id, maxMarks: a.maxMarks, due: a.due, title: a.title }} rows={rows} />
    </Frame>
  );
}

/* ───────── /classes/:id/quizzes ───────── */
export function CourseQuizzes(ctx: Ctx & { c: Course }) {
  const { s, c, now, base } = ctx;
  const roster = rosterFor(c);
  const list = s.quizzes.filter((q) => q.courseId === c.id).sort((a, b) => Date.parse(b.closes) - Date.parse(a.closes));
  return (
    <Frame ctx={ctx} c={c} on="quizzes" kicker={`${c.cls} · auto-marked`} title="Quizzes" em={c.cls} lede="Multiple choice and true/false mark themselves; short answers wait for you. Results show which questions the class found hard.">
      <div className="lx-actions">
        <QuizBuilder courseId={c.id} chapters={c.chapters} current={s.progress[c.id]?.current ?? null} minDate={istDate(now)} defaultClose={istDate(now, 4)} base={`${base}/classes/${c.id}/quizzes`} />
      </div>
      <ul className="lx-cards">
        {list.map((q, i) => {
          const at = s.attempts.filter((t) => t.quizId === q.id);
          const st = quizStats(q, at);
          const open = Date.parse(q.closes) > now;
          return (
            <li key={q.id} className="sx-tile lx-card" style={{ "--i": i } as React.CSSProperties}>
              <p className="sx-tile__k">
                {q.questions.length} questions · {quizMax(q)} marks · {q.timeLimit ? `${q.timeLimit} min` : "untimed"} {!q.published && "· Draft"}
              </p>
              <h2 className="lx-card__t">
                <Link className="lx-stretch" href={`${base}/classes/${c.id}/quizzes/${q.id}`}>
                  {q.title}
                </Link>
              </h2>
              <p className={clsx("lx-card__due", open && "is-open")}>{open ? `Open · closes ${relDays(q.closes, now)}` : `Closed ${fmtDate(q.closes)}`}</p>
              <div className="lx-mini-bars" aria-hidden>
                {st.perQ.map((p, k) => (
                  <span key={k} style={{ "--p": p.of ? (p.right / p.of).toFixed(3) : 0 } as React.CSSProperties} />
                ))}
              </div>
              <p className="lx-card__meta">
                {at.length}/{roster.length} took it · average {Math.round(st.avg * 100)}%{st.pending ? ` · ${st.pending} to mark` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

/* ───────── /classes/:id/quizzes/:qid ───────── */
export function QuizResults(ctx: Ctx & { c: Course; id: string }) {
  const { s, c, base } = ctx;
  const q = s.quizzes.find((x) => x.id === ctx.id && x.courseId === c.id);
  if (!q) notFound();
  const attempts = s.attempts.filter((t) => t.quizId === q.id);
  const st = quizStats(q, attempts);
  const roster = rosterFor(c);
  const shorts: ShortItem[] = [];
  attempts.forEach((t) =>
    q.questions.forEach((x, i) => {
      if (x.kind !== "short") return;
      shorts.push({ attemptId: t.id, index: i, q: i + 1, pupil: pupilById(t.pupilId)?.name ?? "Pupil", answer: String(t.answers[i] ?? ""), model: x.answer, max: x.marks, marks: t.shortMarks[i] });
    }),
  );
  shorts.sort((a, b) => Number(a.marks !== undefined) - Number(b.marks !== undefined));
  const peak = Math.max(1, ...st.bins);
  return (
    <Frame
      ctx={ctx}
      c={c}
      on="quizzes"
      extra={{ href: `${base}/classes/${c.id}/quizzes/${q.id}`, label: q.title }}
      kicker={`${q.questions.length} questions · ${quizMax(q)} marks · closes ${fmtDateTime(q.closes)}`}
      title={q.title}
      tools={<PublishToggle id={q.id} published={q.published} />}
    >
      <div className="lx-results">
        <section className="sx-tile lx-res__sum" aria-label="Summary">
          <p className="lx-big">
            {Math.round(st.avg * 100)}
            <small>% class average</small>
          </p>
          <p className="lx-res__n">
            {attempts.length} of {roster.length} pupils took it
          </p>
          <div className="tp-hist lx-res__hist" role="img" aria-label={`Score spread: ${st.bins.map((b, i) => `${b} pupils ${i * 20}–${(i + 1) * 20}%`).join(", ")}`}>
            {st.bins.map((b, i) => (
              <span key={i} className={clsx("tp-hist__bar", i < 2 && "is-low")} style={{ "--h": (b / peak).toFixed(3) } as React.CSSProperties}>
                <b>{b}</b>
                <i>{i * 20}–{(i + 1) * 20}%</i>
              </span>
            ))}
          </div>
        </section>

        <section className="sx-tile lx-res__qs" aria-labelledby="lx-diff-h">
          <h2 id="lx-diff-h" className="lx-h">
            <span className="sx-tile__k">Question by question</span>
            <span className="sx-tile__t">Where the class struggled</span>
          </h2>
          <ol className="lx-diff">
            {q.questions.map((x, i) => {
              const p = st.perQ[i];
              const pct = p.of ? p.right / p.of : 0;
              return (
                <li key={x.id} className={clsx(pct < 0.5 && "is-hard")}>
                  <span className="lx-diff__n">Q{i + 1}</span>
                  <span className="lx-diff__t">
                    {x.text}
                    <small>
                      {x.kind === "mcq" ? `Answer: ${x.options[x.answer]}` : x.kind === "tf" ? `Answer: ${x.answer ? "True" : "False"}` : "Short answer, marked by you"}
                    </small>
                  </span>
                  <span className="tp-bar lx-diff__bar" style={{ "--p": pct.toFixed(3) } as React.CSSProperties}>
                    <span />
                  </span>
                  <span className="lx-diff__v">{p.of ? `${Math.round(pct * 100)}%` : "–"}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="sx-tile lx-res__short" aria-labelledby="lx-short-h">
          <h2 id="lx-short-h" className="lx-h">
            <span className="sx-tile__k">{shorts.filter((x) => x.marks === undefined).length} waiting</span>
            <span className="sx-tile__t">Short answers</span>
          </h2>
          <ShortMarker items={shorts.slice(0, 12)} />
        </section>

        <section className="sx-tile lx-res__who" aria-labelledby="lx-who-h">
          <h2 id="lx-who-h" className="lx-h">
            <span className="sx-tile__k">Attempts</span>
            <span className="sx-tile__t">Scores</span>
          </h2>
          <ul className="lx-scores">
            {attempts
              .map((t) => ({ t, sc: scoreAttempt(q, t), p: pupilById(t.pupilId) }))
              .sort((a, b) => b.sc.score - a.sc.score)
              .map(({ t, sc, p }) => (
                <li key={t.id}>
                  <span>{p?.name}</span>
                  <span className="tp-bar" style={{ "--p": (sc.score / sc.max).toFixed(3) } as React.CSSProperties}>
                    <span />
                  </span>
                  <b>
                    {sc.score}/{sc.max}
                  </b>
                  <small>
                    {Math.floor(t.seconds / 60)}m {t.seconds % 60}s{sc.pending ? " · short to mark" : ""}
                  </small>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </Frame>
  );
}

/* ───────── /classes/:id/gradebook ───────── */
export function CourseGradebook(ctx: Ctx & { c: Course }) {
  const { s, c, now } = ctx;
  const gb = gradebook(s, c, now);
  return (
    <Frame ctx={ctx} c={c} on="gradebook" kicker={`${c.cls} · ${gb.rows.length} pupils · ${gb.cols.length} assessments`} title="Gradebook" em={c.cls} lede="Tests, assignments and quizzes in one grid, in date order. Colour shows the band; the line shows each pupil's direction.">
      <Gradebook
        cols={gb.cols}
        rows={gb.rows.map((r) => ({ id: r.pupil.id, roll: r.pupil.roll, name: r.pupil.name, cells: r.cells, cat: r.cat, weighted: r.weighted, trend: r.trend }))}
        weights={c.weights}
        file={`${c.cls.replace(/\s+/g, "-")}-${c.subject}-gradebook.csv`}
      />
    </Frame>
  );
}

/* ───────── /classes/:id/discussion ───────── */
export function CourseDiscussion(ctx: Ctx & { c: Course }) {
  const { s, c } = ctx;
  const names = Object.fromEntries(ALL_PUPILS.map((p) => [p.id, p.name]));
  return (
    <Frame ctx={ctx} c={c} on="discussion" kicker={`${c.cls} · class feed`} title="Discussion" em={c.cls} lede="Announcements and questions for this class. Pin what matters; pupils can reply.">
      <Discussion courseId={c.id} posts={s.posts.filter((p) => p.courseId === c.id)} names={names} me="teacher" teacherName={demoTeacher.short} />
    </Frame>
  );
}
