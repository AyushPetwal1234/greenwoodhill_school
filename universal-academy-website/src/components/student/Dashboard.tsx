import clsx from "clsx";
import { downloads, news, school } from "@/content/school";
import { attendance, demoStudent, examYear, exams, homework, marks, terms } from "@/content/student-demo";
import { THEMES, type SectionKey, type Theme } from "./themes";
import { dayNum, fmtDay, fromDayNum, ist, partOfDay } from "./dates";
import { AttendanceSummary, ExamYear, FeesBar, SessionHeatmap } from "./charts";
import { HomeworkList, HomeworkProvider, HomeworkStat, type HomeworkRow } from "./Homework";
import DayDial from "./DayDial";
import Radar from "./Radar";
import BusStrip from "./BusStrip";
import Notices, { type Notice } from "./Notices";
import FocusTimer from "./FocusTimer";
import Palette, { type PaletteLink } from "./Palette";
import DashMotion from "./DashMotion";
import { Ext, Num, Rolling, Tile } from "./ui";
import "./bento.css";
import Link from "next/link";
import type { LmsState } from "@/lib/lms/types";
import { scoreAttempt, subStatus } from "@/lib/lms/grade";
import { demoTeacher } from "@/content/teacher-demo";
import { DEMO_STUDENT_ID } from "@/content/student-demo";

const sheet = (label: string) => downloads.dateSheets.find((d) => d.label === label);
const forClass = (list: { label: string; href: string }[]) => list.find((d) => d.label === demoStudent.downloadsKey);

/** Notices that point at a real document get a link to it. */
function noticeHref(title: string): string | undefined {
  if (/syllabus/i.test(title)) return forClass(downloads.syllabus)?.href;
  if (/date sheet/i.test(title)) return sheet("PT-3")?.href;
  if (/book list/i.test(title)) return downloads.ncert.href;
  return undefined;
}

const TILE_ORDER: SectionKey[] = ["today", "homework", "classroom", "results", "exams", "bus", "attendance", "fees", "notices", "focus", "downloads"];

/**
 * "Mission control for a school day": a bento of live tiles. Server component; the interactive tiles are
 * client islands. Layout lives in bento.css (grid-template-areas per breakpoint); each direction's look
 * comes from tokens in student-{a,b,c}.css.
 */
export default function Dashboard({ theme, done, now, lms }: { theme: Theme; done: Record<string, boolean>; now: number; lms: LmsState }) {
  const t = ist(now);
  const today = dayNum(t.y, t.m, t.d);
  const copy = THEMES[theme];
  const [g1, g2] = copy.greet(partOfDay(t.mins));

  const cls = `${demoStudent.cls}-${demoStudent.section}`;
  // Homework the class teacher set in the staff portal comes first, newest first.
  const fromTeacher: HomeworkRow[] = lms.homework
    .filter((h) => h.cls === cls)
    .map((h) => {
      const [y, m, d] = h.due.split("-").map(Number);
      const diff = dayNum(y, m - 1, d) - today;
      return {
        id: h.id,
        subject: h.subject,
        title: h.title,
        detail: h.detail || `Set by ${demoTeacher.short}.`,
        dueDate: h.due,
        dueLabel: diff <= 0 ? "Today" : diff === 1 ? "Tomorrow" : fmtDay(dayNum(y, m - 1, d)),
        soon: diff <= 1,
        fresh: now - Date.parse(h.at) < 36 * 3600_000,
      };
    });
  // Seeded homework dates are relative to today so the sample never looks stale. Sundays roll to Monday.
  const seeded: HomeworkRow[] = homework.map((h) => {
    let n = today + h.dueIn;
    if (fromDayNum(n).dow === 0) n += 1;
    const diff = n - today;
    const { y, m, d } = fromDayNum(n);
    return {
      id: h.id,
      subject: h.subject,
      title: h.title,
      detail: h.detail,
      dueDate: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      dueLabel: diff <= 0 ? "Today" : diff === 1 ? "Tomorrow" : fmtDay(n),
      soon: diff <= 1,
    };
  });
  const rows = [...fromTeacher, ...seeded];

  // Classroom (LMS) summary for the class's Chemistry course.
  const course = lms.courses.find((c) => c.cls === cls);
  const myAsg = course ? lms.assignments.filter((a) => a.courseId === course.id && a.published) : [];
  const nextDue = myAsg
    .filter((a) => subStatus(a, lms.submissions.find((x) => x.assignmentId === a.id && x.pupilId === DEMO_STUDENT_ID), now) === "open")
    .sort((a, b) => Date.parse(a.due) - Date.parse(b.due))[0];
  const openQuiz = course ? lms.quizzes.find((q) => q.courseId === course.id && q.published && Date.parse(q.closes) > now && !lms.attempts.some((t) => t.quizId === q.id && t.pupilId === DEMO_STUDENT_ID)) : undefined;
  const returned = lms.submissions
    .filter((x) => x.pupilId === DEMO_STUDENT_ID && x.returnedAt && myAsg.some((a) => a.id === x.assignmentId))
    .sort((a, b) => Date.parse(b.returnedAt!) - Date.parse(a.returnedAt!))[0];
  const returnedA = returned && myAsg.find((a) => a.id === returned.assignmentId);
  const lastQuiz = lms.attempts
    .filter((t) => t.pupilId === DEMO_STUDENT_ID)
    .map((t) => ({ t, q: lms.quizzes.find((q) => q.id === t.quizId)! }))
    .filter((x) => x.q)
    .sort((a, b) => Date.parse(b.t.at) - Date.parse(a.t.at))[0];
  const newMats = course ? lms.materials.filter((m) => m.courseId === course.id && m.published && now - Date.parse(m.at) < 7 * 86_400_000).length : 0;
  const lmsBase = `/${theme}/student/classes/${course?.id ?? ""}`;

  const pct = (attendance.present / attendance.working) * 100;
  const [pctWhole, pctDec] = pct.toFixed(1).split(".");
  const upcoming = exams
    .map((e) => {
      const [y, m, d] = e.start.split("-").map(Number);
      return { ...e, inDays: dayNum(y, m - 1, d) - today, href: sheet(e.dateSheet)?.href };
    })
    .filter((e) => e.inDays >= 0);
  const nextExam = upcoming[0];
  const avgs = terms.map((_, i) => Math.round(marks.reduce((s, m) => s + m.scores[i], 0) / marks.length));
  const latestAvg = avgs[avgs.length - 1];
  const prevAvg = avgs[avgs.length - 2];
  const todayIso = `${t.y}-${String(t.m + 1).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`;
  const classNotices: Notice[] = lms.notices
    .filter((n) => n.cls === cls)
    .map((n) => ({ tag: `From ${demoTeacher.short}`, title: n.title, body: n.body, date: new Date(n.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) }));
  const notices: Notice[] = [...classNotices, ...news.filter((n) => n.expires >= todayIso).map((n) => ({ ...n, href: noticeHref(n.title) }))];
  const syllabus = forClass(downloads.syllabus);
  const summer = forClass(downloads.summerHomework);
  const sheets = Object.fromEntries(downloads.dateSheets.map((d) => [d.label, d.href]));

  // Progress from the last finished exam to the next one, for the stat meter.
  const lastDone = [...examYear].reverse().find((e) => {
    const [y, m, d] = e.end.split("-").map(Number);
    return dayNum(y, m - 1, d) < today;
  });
  const lastEnd = lastDone ? (() => { const [y, m, d] = lastDone.end.split("-").map(Number); return dayNum(y, m - 1, d); })() : today;
  const toExam = nextExam ? Math.min(1, Math.max(0, (today - lastEnd) / Math.max(1, nextExam.inDays + today - lastEnd))) : 0;

  const docs = [
    syllabus && { title: "Syllabus 2026–27", sub: syllabus.label, type: "PDF", href: syllabus.href },
    summer && { title: "Summer holiday homework", sub: summer.label, type: "PDF", href: summer.href },
    { title: "Book list", sub: "Classes I – XII (ICSE / ISC)", type: "PDF", href: downloads.ncert.href },
  ].filter((x): x is { title: string; sub: string; type: string; href: string } => !!x);
  if (nextExam?.href) docs.push({ title: `${nextExam.short} date sheet`, sub: nextExam.when, type: "PDF", href: nextExam.href });

  const links: PaletteLink[] = [
    ...docs.filter((d) => !d.title.includes("date sheet")).map((d) => ({ label: d.title, hint: d.type, href: d.href })),
    ...upcoming.filter((e) => e.href).map((e) => ({ label: `${e.short} date sheet`, hint: "PDF", href: e.href! })),
    ...["PT-1", "PT-2"].flatMap((l) => (sheet(l) ? [{ label: `${l} date sheet (earlier)`, hint: "PDF", href: sheet(l)!.href }] : [])),
  ];
  const tiles = TILE_ORDER.map((k) => ({ id: `sx-${k}`, label: `${copy.sections[k].title}` }));
  const idx = (k: SectionKey) => TILE_ORDER.indexOf(k) + 1;

  return (
    <div id="sx-root" className={clsx("sx", "sx-pre", `sx--${theme}`)} suppressHydrationWarning>
      <DashMotion theme={theme} root="#sx-root" />
      <HomeworkProvider items={rows} initial={done}>
        <div className="sx-bento">
          {/* ── greeting + stats ── */}
          <section className="sx-hello" style={{ gridArea: "hello" }} aria-labelledby="sx-hello-title">
            <div className="sx-hello__id">
              <span className="sx-avatar" aria-hidden>
                {demoStudent.initials}
              </span>
              <p className="sx-hello__kicker">
                {demoStudent.classLabel} · Section {demoStudent.section} · Roll {demoStudent.rollNo}
              </p>
            </div>
            <div className="sx-hello__title-wrap">
              <h1 id="sx-hello-title" className="sx-hello__title">
                {g1} <em>{g2}</em>
              </h1>
            </div>
            <p className="sx-hello__meta">
              Admission no. {demoStudent.admissionNo} · Session {demoStudent.session} · {school.fullName}
            </p>
            <div className="sx-hello__tools">
              <Palette tiles={tiles} links={links} home={copy.home} />
            </div>
            <ul className="sx-stats">
              <li className="sx-stat sx-stat--att">
                <span className="sx-stat__v">
                  <Num n={Number(pctWhole)} frac={`.${pctDec}%`} />
                </span>
                <span className="sx-stat__l">Attendance</span>
                <span className="sx-meter" aria-hidden>
                  <span style={{ "--p": (pct / 100).toFixed(3) } as React.CSSProperties} />
                </span>
                <span className="sx-stat__n">
                  {attendance.present} of {attendance.working} days
                </span>
              </li>
              <li className="sx-stat sx-stat--hw">
                <HomeworkStat />
              </li>
              <li className="sx-stat sx-stat--exam">
                <span className="sx-stat__v">{nextExam ? <Num n={nextExam.inDays} frac="d" /> : "—"}</span>
                <span className="sx-stat__l">{nextExam ? `To ${nextExam.short}` : "No exams set"}</span>
                <span className="sx-meter" aria-hidden>
                  <span style={{ "--p": toExam.toFixed(3) } as React.CSSProperties} />
                </span>
                <span className="sx-stat__n">{nextExam?.when}</span>
              </li>
              <li className="sx-stat sx-stat--avg">
                <span className="sx-stat__v">
                  <Num n={latestAvg} frac="%" />
                </span>
                <span className="sx-stat__l">{terms[terms.length - 1]} average</span>
                <svg className="sx-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
                  <polyline
                    points={avgs.map((a, i) => `${(i / (avgs.length - 1)) * 96 + 2},${(26 - ((a - 70) / 20) * 24).toFixed(1)}`).join(" ")}
                    pathLength={1}
                    className="sx-draw"
                    data-len="1"
                  />
                  {avgs.map((a, i) => (
                    <circle key={i} cx={(i / (avgs.length - 1)) * 96 + 2} cy={(26 - ((a - 70) / 20) * 24).toFixed(1)} r={i === avgs.length - 1 ? 3 : 2} />
                  ))}
                </svg>
                <span className="sx-stat__n">
                  {latestAvg - prevAvg >= 0 ? "▲" : "▼"} {Math.abs(latestAvg - prevAvg)} on {terms[terms.length - 2]}
                </span>
              </li>
            </ul>
          </section>

          <Tile theme={theme} k="today" area="dial" i={idx("today")}>
            <DayDial serverNow={now} />
          </Tile>

          <Tile theme={theme} k="homework" area="hw" i={idx("homework")}>
            <HomeworkList />
          </Tile>

          <Tile theme={theme} k="classroom" area="lms" i={idx("classroom")} aside={<Link className="sx-link" href={`/${theme}/student/classes`}>All classes →</Link>}>
            <ul className="sx-lms">
              <li className={nextDue ? "is-todo" : ""}>
                <span className="sx-lms__k">To hand in</span>
                {nextDue ? (
                  <Link href={`${lmsBase}/assignments/${nextDue.id}`}>
                    <strong>{nextDue.title}</strong>
                    <span>Due {new Date(nextDue.due).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span>
                  </Link>
                ) : (
                  <span className="sx-lms__none">All handed in</span>
                )}
              </li>
              <li className={openQuiz ? "is-todo" : ""}>
                <span className="sx-lms__k">Quiz</span>
                {openQuiz ? (
                  <Link href={`${lmsBase}/quizzes/${openQuiz.id}`}>
                    <strong>{openQuiz.title}</strong>
                    <span>{openQuiz.questions.length} questions · {openQuiz.timeLimit ? `${openQuiz.timeLimit} min` : "untimed"}</span>
                  </Link>
                ) : lastQuiz ? (
                  <Link href={`${lmsBase}/quizzes/${lastQuiz.q.id}`}>
                    <strong>{lastQuiz.q.title}</strong>
                    <span>
                      You scored {scoreAttempt(lastQuiz.q, lastQuiz.t).score}/{scoreAttempt(lastQuiz.q, lastQuiz.t).max}
                    </span>
                  </Link>
                ) : (
                  <span className="sx-lms__none">No quiz open</span>
                )}
              </li>
              <li>
                <span className="sx-lms__k">Came back</span>
                {returned && returnedA ? (
                  <Link href={`${lmsBase}/assignments/${returnedA.id}`}>
                    <strong>
                      {returned.marks}/{returnedA.maxMarks} · {returnedA.title}
                    </strong>
                    <span>&ldquo;{returned.comment}&rdquo;</span>
                  </Link>
                ) : (
                  <span className="sx-lms__none">Nothing marked yet</span>
                )}
              </li>
              <li>
                <span className="sx-lms__k">New this week</span>
                <Link href={lmsBase}>
                  <strong>
                    {newMats} new material{newMats === 1 ? "" : "s"}
                  </strong>
                  <span>Notes, links and files from {demoTeacher.short}</span>
                </Link>
              </li>
            </ul>
          </Tile>

          <Tile theme={theme} k="results" area="radar" i={idx("results")}>
            <Radar />
          </Tile>

          <Tile theme={theme} k="exams" area="exam" i={idx("exams")}>
            {nextExam ? (
              <div className="sx-exam">
                <p className="sx-exam__count">
                  <Rolling value={nextExam.inDays} />
                  <span className="sp-sr">{nextExam.inDays}</span>
                  <span className="sx-exam__unit">days</span>
                </p>
                <p className="sx-exam__to">
                  to <strong>{nextExam.name}</strong> · {nextExam.when}
                </p>
                {nextExam.href && (
                  <a className="sx-link" href={nextExam.href} target="_blank" rel="noopener noreferrer">
                    Date sheet (PDF)
                    <Ext />
                    <span className="sp-sr"> for {nextExam.name}, opens in a new tab</span>
                  </a>
                )}
              </div>
            ) : (
              <p className="sx-exam__to">No exams set.</p>
            )}
            <ExamYear today={today} sheets={sheets} />
            <p className="sx-fine">~ month is a demo estimate. Linked date sheets are the latest the school has published online.</p>
          </Tile>

          <Tile theme={theme} k="bus" area="bus" i={idx("bus")}>
            <BusStrip serverNow={now} />
          </Tile>

          <Tile theme={theme} k="attendance" area="att" i={idx("attendance")}>
            <div className="sx-att">
              <AttendanceSummary />
              <SessionHeatmap />
            </div>
          </Tile>

          <Tile theme={theme} k="fees" area="fees" i={idx("fees")}>
            <FeesBar />
          </Tile>

          <Tile theme={theme} k="notices" area="news" i={idx("notices")}>
            <Notices items={notices} />
          </Tile>

          <Tile theme={theme} k="focus" area="focus" i={idx("focus")}>
            <FocusTimer />
          </Tile>

          <Tile theme={theme} k="downloads" area="dl" i={idx("downloads")}>
            <ul className="sx-dl">
              {docs.map((d) => (
                <li key={d.href}>
                  <a className="sx-dl__a" href={d.href} target="_blank" rel="noopener noreferrer">
                    <span className="sx-dl__type">{d.type}</span>
                    <span className="sx-dl__title">{d.title}</span>
                    <span className="sx-dl__sub">{d.sub}</span>
                    <Ext />
                    <span className="sp-sr"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </Tile>
        </div>
      </HomeworkProvider>

      <aside className="sx-foot" aria-label="About this demo">
        <p>
          This is a demo of a branded portal: the student, marks, attendance, fees and bus are fictional. Date sheets, syllabus, holiday
          homework and notices are the school&rsquo;s real documents.
        </p>
      </aside>
    </div>
  );
}
