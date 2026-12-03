import Link from "next/link";
import clsx from "clsx";
import { bells } from "@/content/student-demo";
import { demoTeacher, duties, leaveBalance, teacherTimetable } from "@/content/teacher-demo";
import { ROSTERS, TERM_TEST } from "@/content/lms-demo";
import type { Theme } from "@/components/student/themes";
import { DAYS, DAYS3, MONTHS3, clock, dayNum, fromDayNum, ist, partOfDay } from "@/components/student/dates";
import DayDial from "@/components/student/DayDial";
import DashMotion from "@/components/student/DashMotion";
import { Num, TileFrame } from "@/components/student/ui";
import { schoolDay } from "@/components/student/schoolday";
import { subjectShort, subjectStyle } from "@/components/student/subjects";
import { concerns, courseProgress, testAverages } from "@/lib/lms/grade";
import type { LmsState } from "@/lib/lms/types";
import { TTHEMES, type TSection } from "./themes";
import Register from "./Register";
import QuickHomework from "./QuickHomework";
import MarksEntry from "./MarksEntry";
import ClassNotice from "./ClassNotice";
import LeaveTile from "./LeaveTile";
import TeacherPalette, { type PaletteNav } from "./TeacherPalette";
import Mono from "./Mono";

const ORDER: TSection[] = ["today", "register", "homework", "marks", "insights", "classes", "week", "duties", "notice", "leave"];
const iso = (n: number) => {
  const { y, m, d } = fromDayNum(n);
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

/** The teacher's day as a bento ("the register, reimagined"). Server component with client islands. */
export default function TeacherDashboard({ theme, s, now, base }: { theme: Theme; s: LmsState; now: number; base: string }) {
  const t = ist(now);
  const today = dayNum(t.y, t.m, t.d);
  const date = iso(today);
  const copy = TTHEMES[theme];
  const [g1, g2] = copy.greet(partOfDay(t.mins));
  const sec = (k: TSection) => copy.sections[k];
  const idx = (k: TSection) => ORDER.indexOf(k) + 1;
  const cls = demoTeacher.classTeacherOf;
  const roster = ROSTERS[cls];

  // today's teaching
  const day = schoolDay(now, teacherTimetable);
  const teaching = day.slots.filter((x) => x.lesson && x.lesson.subject !== "Free period");

  // register
  const reg = s.register[date]?.[cls];

  // marking queue across classes
  const toMark = s.submissions.filter((x) => !x.returnedAt && s.assignments.some((a) => a.id === x.assignmentId)).length;
  const ut = s.tests.find((x) => x.id === "x-b-sci-ut4")!;
  const utBlank = Object.values(ut.marks).filter((v) => v === null).length;

  // next school day for homework
  let due = today + 1;
  if (fromDayNum(due).dow === 0) due++;

  // insights
  const trend = s.attendanceTrend[cls] ?? [];
  const avgs = testAverages(s, "x-b-sci");
  const worry = concerns(s, cls, now).slice(0, 4);
  const lastAvg = avgs.find((a) => a.name === TERM_TEST)?.pct ?? 0;
  const tmin = 80, tmax = 100;
  const tx = (i: number) => (i / Math.max(1, trend.length - 1)) * 296 + 2;
  const ty = (v: number) => 74 - ((Math.max(tmin, v) - tmin) / (tmax - tmin)) * 70;

  const courses = s.courses;
  const links: PaletteNav[] = [
    { label: "My classes", href: `${base}/classes`, group: "Go to" },
    ...courses.flatMap((c) => [
      { label: `${c.title}: materials`, href: `${base}/classes/${c.id}`, group: "Classes" },
      { label: `${c.title}: assignments`, href: `${base}/classes/${c.id}/assignments`, group: "Classes" },
      { label: `${c.title}: quizzes`, href: `${base}/classes/${c.id}/quizzes`, group: "Classes" },
      { label: `${c.title}: gradebook`, href: `${base}/classes/${c.id}/gradebook`, group: "Classes" },
    ]),
    { label: "Open the student portal (X-B)", href: `/${theme}/student`, group: "Open" },
  ];
  const tiles = ORDER.map((k) => ({ id: `sx-${k}`, label: sec(k).title }));
  const weekDays = [1, 2, 3, 4, 5, 6];
  const periods = bells.filter((b) => b.kind === "period");
  const todayDuties = duties.filter((d) => d.dow === (t.dow === 0 ? 1 : t.dow));
  const teachClasses = [...new Map(courses.map((c) => [c.cls, { cls: c.cls, subject: c.subject }])).values()];

  return (
    <div id="sx-root" className={clsx("sx", "sx-pre", `sx--${theme}`, "tp")} suppressHydrationWarning>
      <DashMotion theme={theme} root="#sx-root" />
      <div className="sx-bento tp-bento">
        {/* greeting */}
        <section className="sx-hello" style={{ gridArea: "hello" }} aria-labelledby="sx-hello-title">
          <div className="sx-hello__id">
            <span className="sx-avatar" aria-hidden>
              {demoTeacher.initials}
            </span>
            <p className="sx-hello__kicker">
              {demoTeacher.subject} · Class teacher, {cls} · {demoTeacher.staffId}
            </p>
          </div>
          <div className="sx-hello__title-wrap">
            <h1 id="sx-hello-title" className="sx-hello__title">
              {g1} <em>{g2}</em>
            </h1>
          </div>
          <p className="sx-hello__meta">
            {DAYS[t.dow]} {t.d} {MONTHS3[t.m]} · {demoTeacher.department} · Session {demoTeacher.session}
          </p>
          <div className="sx-hello__tools">
            <TeacherPalette tiles={tiles} nav={links} />
            <Link href={`${base}/classes`} className="sx-k tp-k">
              <span className="sx-k__l">My classes</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
          <ul className="sx-stats">
            <li className="sx-stat">
              <span className="sx-stat__v">
                <Num n={teaching.length} />
              </span>
              <span className="sx-stat__l">Classes today</span>
              <span className="sx-dots" aria-hidden>
                {day.slots
                  .filter((x) => x.bell.kind === "period")
                  .map((x) => (
                    <span key={x.bell.id} className={clsx(x.lesson?.subject !== "Free period" && "is-on")} style={subjectStyle(x.lesson?.subject ?? "")} />
                  ))}
              </span>
              <span className="sx-stat__n">{8 - teaching.length} free periods</span>
            </li>
            <li className="sx-stat">
              <span className="sx-stat__v tp-stat__word">{reg ? "Done" : "Due"}</span>
              <span className="sx-stat__l">Register · {cls}</span>
              <span className="sx-meter" aria-hidden>
                <span style={{ "--p": reg ? 1 : 0.06 } as React.CSSProperties} />
              </span>
              <span className="sx-stat__n">{reg ? `${Object.values(reg.marks).filter((m) => m === "P").length} of ${roster.length} present` : "Not taken yet today"}</span>
            </li>
            <li className="sx-stat">
              <span className="sx-stat__v">
                <Num n={toMark + utBlank} />
              </span>
              <span className="sx-stat__l">To mark</span>
              <span className="sx-meter" aria-hidden>
                <span style={{ "--p": Math.min(1, (toMark + utBlank) / 40).toFixed(3) } as React.CSSProperties} />
              </span>
              <span className="sx-stat__n">
                {toMark} submissions · {utBlank} test scripts
              </span>
            </li>
            <li className="sx-stat">
              <span className="sx-stat__v">
                <Num n={Math.round(lastAvg)} frac="%" />
              </span>
              <span className="sx-stat__l">{cls} {TERM_TEST}</span>
              <svg className="sx-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
                <polyline points={avgs.map((a, i) => `${(i / Math.max(1, avgs.length - 1)) * 96 + 2},${(26 - ((a.pct - 50) / 40) * 24).toFixed(1)}`).join(" ")} pathLength={1} className="sx-draw" data-len="1" />
              </svg>
              <span className="sx-stat__n">{demoTeacher.subject} class average</span>
            </li>
          </ul>
        </section>

        <TileFrame id="today" {...sec("today")} area="dial" i={idx("today")}>
          <DayDial serverNow={now} table={teacherTimetable} />
        </TileFrame>

        <TileFrame id="register" {...sec("register")} area="reg" i={idx("register")}>
          <Register
            cls={cls}
            date={date}
            dateLabel={`${DAYS[t.dow]}, ${t.d} ${MONTHS3[t.m]}`}
            roster={roster.map((p) => ({ id: p.id, roll: p.roll, name: p.name }))}
            initial={reg?.marks ?? {}}
            submittedAt={reg?.at ?? null}
          />
        </TileFrame>

        <TileFrame id="homework" {...sec("homework")} area="hw" i={idx("homework")}>
          <QuickHomework classes={teachClasses} defaultDue={iso(due)} minDue={date} recent={s.homework} studentHref={`/${theme}/student#sx-homework`} />
        </TileFrame>

        <TileFrame id="marks" {...sec("marks")} area="marks" i={idx("marks")} aside={<span className="sx-chip">{cls} · out of {ut.max}</span>}>
          <MarksEntry test={{ id: ut.id, name: ut.name, max: ut.max }} rows={roster.map((p) => ({ id: p.id, roll: p.roll, name: p.name, mark: ut.marks[p.id] ?? null }))} />
        </TileFrame>

        <TileFrame id="insights" {...sec("insights")} area="ins" i={idx("insights")}>
          <div className="tp-ins">
            <figure className="tp-ins__trend">
              <figcaption>Attendance, last {trend.length} school days</figcaption>
              <svg viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={`Daily attendance between ${Math.min(...trend.map((x) => x.pct))}% and ${Math.max(...trend.map((x) => x.pct))}%`}>
                <line x1="0" x2="300" y1={ty(90)} y2={ty(90)} className="tp-ins__ref" />
                <path d={`M2,78 ${trend.map((p, i) => `L${tx(i).toFixed(1)},${ty(p.pct).toFixed(1)}`).join(" ")} L298,78 Z`} className="tp-ins__area" />
                <polyline points={trend.map((p, i) => `${tx(i).toFixed(1)},${ty(p.pct).toFixed(1)}`).join(" ")} className="tp-ins__line sx-draw" pathLength={1} data-len="1" />
              </svg>
              <p className="tp-ins__cap">
                <span>90% line</span>
                <span>Today&rsquo;s register adds to this</span>
              </p>
            </figure>
            <figure className="tp-ins__avgs">
              <figcaption>{demoTeacher.subject} class average by test</figcaption>
              <ul>
                {avgs.map((a) => (
                  <li key={a.name}>
                    <span className="tp-ins__n">{a.name}</span>
                    <span className="tp-bar" style={{ "--p": (a.pct / 100).toFixed(3) } as React.CSSProperties}>
                      <span />
                    </span>
                    <span className="tp-ins__v">{Math.round(a.pct)}%</span>
                  </li>
                ))}
              </ul>
            </figure>
            <div className="tp-ins__worry">
              <p className="tp-ins__h">Needs a word</p>
              <ul>
                {worry.map((w) => (
                  <li key={w.pupil.id}>
                    <Mono id={w.pupil.id} name={w.pupil.name} />
                    <span className="tp-ins__who">
                      {w.pupil.name}
                      <small>Roll {w.pupil.roll}</small>
                    </span>
                    <span className="tp-ins__why">
                      {w.reasons.map((r) => (
                        <span key={r} className="sx-chip sx-chip--due">
                          {r}
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </TileFrame>

        <TileFrame id="classes" {...sec("classes")} area="cls" i={idx("classes")} aside={<Link className="sx-link" href={`${base}/classes`}>All classes →</Link>}>
          <ul className="tp-courses">
            {courses.map((c) => {
              const pr = courseProgress(s, c);
              const cur = c.chapters.find((x) => x.id === pr.current);
              const pend = s.submissions.filter((x) => !x.returnedAt && s.assignments.some((a) => a.id === x.assignmentId && a.courseId === c.id)).length;
              const openQ = s.quizzes.filter((q) => q.courseId === c.id && q.published && Date.parse(q.closes) > now).length;
              return (
                <li key={c.id}>
                  <Link href={`${base}/classes/${c.id}`} className="tp-course" style={subjectStyle(c.subject)}>
                    <span className="tp-course__cls">{c.cls}</span>
                    <span className="tp-course__sub">{c.subject}</span>
                    <span className="tp-course__now">{cur ? `Now: Ch ${cur.n} · ${cur.title}` : "Between chapters"}</span>
                    <span className="tp-course__bar" style={{ "--p": pr.pct.toFixed(3) } as React.CSSProperties} aria-hidden>
                      <span />
                    </span>
                    <span className="tp-course__meta">
                      {pr.covered}/{pr.total} chapters · {pend} to mark · {openQ} quiz{openQ === 1 ? "" : "zes"} open
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </TileFrame>

        <TileFrame id="week" {...sec("week")} area="week" i={idx("week")}>
          <div className="tp-week" role="region" aria-label="Your timetable this week" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sp-sr">Period</span>
                  </th>
                  {weekDays.map((d) => (
                    <th key={d} scope="col" className={clsx(d === t.dow && "is-today")}>
                      {DAYS3[d]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((p, i) => (
                  <tr key={p.id}>
                    <th scope="row">
                      <span className="tp-week__p">{i + 1}</span>
                      <span className="tp-week__t">{clock(p.start)}</span>
                    </th>
                    {weekDays.map((d) => {
                      const l = teacherTimetable[d][i];
                      const free = l.subject === "Free period";
                      const isNow = d === day.dow && day.cur?.bell.id === p.id;
                      return (
                        <td key={d} className={clsx(free && "is-free", d === t.dow && "is-today", isNow && "is-now")} style={subjectStyle(l.subject)}>
                          {free ? (
                            <span className="tp-week__free">Free</span>
                          ) : (
                            <>
                              <strong>{l.cls}</strong>
                              <span>{subjectShort(l.subject)}</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TileFrame>

        <TileFrame id="duties" {...sec("duties")} area="duty" i={idx("duties")}>
          <ul className="tp-duties">
            {(todayDuties.length ? todayDuties : []).map((d) => (
              <li key={d.what} className={clsx("tp-duty", `is-${d.kind}`, "is-today")}>
                <span className="tp-duty__when">Today · {d.when}</span>
                <strong>{d.what}</strong>
                <span>{d.where}</span>
              </li>
            ))}
            {duties
              .filter((d) => !todayDuties.includes(d))
              .map((d) => (
                <li key={`${d.dow}-${d.what}`} className={clsx("tp-duty", `is-${d.kind}`)}>
                  <span className="tp-duty__when">
                    {DAYS3[d.dow]} · {d.when}
                  </span>
                  <strong>{d.what}</strong>
                  <span>{d.where}</span>
                </li>
              ))}
          </ul>
        </TileFrame>

        <TileFrame id="notice" {...sec("notice")} area="notice" i={idx("notice")}>
          <ClassNotice cls={cls} recent={s.notices.filter((n) => n.cls === cls)} />
        </TileFrame>

        <TileFrame id="leave" {...sec("leave")} area="leave" i={idx("leave")}>
          <LeaveTile balance={leaveBalance} requests={s.leave} minDate={date} />
        </TileFrame>
      </div>

      <aside className="sx-foot" aria-label="About this sample">
        <p>
          A sample of a branded staff portal. The teacher, pupils, marks, attendance and timetable are fictional. Changes you make here are saved on
          this server only and flow through to the sample student portal.
        </p>
      </aside>
    </div>
  );
}
