import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import { demoTeacherLogin } from "@/content/teacher-demo";
import type { Theme } from "@/components/student/themes";
import { requestTime } from "@/components/student/server/session";
import { getLms } from "@/lib/lms/store";
import { teacherId } from "./server/session";
import { TTHEMES } from "./themes";
import { alumniHref } from "@/lib/concept";
import TeacherSignIn from "./SignIn";
import TeacherAside from "./Aside";
import TeacherDashboard from "./Dashboard";
import { AssignmentInbox, ClassesIndex, CourseAssignments, CourseDiscussion, CourseGradebook, CourseMaterials, CourseQuizzes, QuizResults } from "@/components/lms/teacher/pages";
import "@/components/student/student.css";
import "@/components/student/bento.css";
import "./teacher.css";

/**
 * The staff portal for one direction. Server component: only renders the dashboard and LMS pages when the
 * `ua_teacher` cookie is valid. `path` is the rest of the URL after /{theme}/teacher.
 */
export default async function TeacherPage({ theme, path = [], signedOut }: { theme: Theme; path?: string[]; signedOut?: boolean }) {
  const signedIn = !!(await teacherId());
  const copy = TTHEMES[theme];
  const base = `/${theme}/teacher`;
  const now = requestTime();

  let body: React.ReactNode = null;
  let section: "today" | "classes" = "today";
  if (signedIn) {
    const s = await getLms();
    const ctx = { theme, s, now, base };
    const [p0, cid, sub, id, ...rest] = path;
    const c = cid ? s.courses.find((x) => x.id === cid) : undefined;
    if (rest.length) notFound();
    if (!p0) body = <TeacherDashboard theme={theme} s={s} now={now} base={base} />;
    else if (p0 !== "classes") notFound();
    else {
      section = "classes";
      if (!cid) body = <ClassesIndex {...ctx} />;
      else if (!c) notFound();
      else if (!sub) body = <CourseMaterials {...ctx} c={c} />;
      else if (sub === "assignments") body = id ? <AssignmentInbox {...ctx} c={c} id={id} /> : <CourseAssignments {...ctx} c={c} />;
      else if (sub === "quizzes") body = id ? <QuizResults {...ctx} c={c} id={id} /> : <CourseQuizzes {...ctx} c={c} />;
      else if (sub === "gradebook" && !id) body = <CourseGradebook {...ctx} c={c} />;
      else if (sub === "discussion" && !id) body = <CourseDiscussion {...ctx} c={c} />;
      else notFound();
    }
  }
  // Signed out on a deep link: the sign-in form below refreshes this same URL once signed in.

  return (
    <div className={`sp sp--${theme} tp-root`} data-state={signedIn ? "in" : "out"}>
      <a href="#sp-main" className="sp-skip">
        Skip to content
      </a>
      <header className="sp-top">
        <Link href={copy.home} className="sp-top__brand" aria-label={`${school.fullName} home`}>
          <Image src={brand.crest.src} width={brand.crest.width} height={brand.crest.height} alt="" className="sp-top__crest" sizes="40px" priority />
          <span className="sp-top__name">
            {school.name}
            <small>{copy.portalName}</small>
          </span>
        </Link>
        {signedIn && (
          <nav className="tp-nav" aria-label="Staff portal">
            <Link href={base} className={clsx("tp-nav__a", section === "today" && "is-on")} aria-current={section === "today" ? "page" : undefined}>
              Today
            </Link>
            <Link href={`${base}/classes`} className={clsx("tp-nav__a", section === "classes" && "is-on")} aria-current={section === "classes" ? "page" : undefined}>
              My classes
            </Link>
            <Link href={alumniHref(theme, "/alumni#mentoring")} className="tp-nav__a" title="Invite a former student for a guest lecture or career talk">
              Alumni
            </Link>
          </nav>
        )}
        <nav className="sp-top__nav" aria-label="Portal">
          <Link href={copy.home} className="sp-top__back">
            <span aria-hidden>←</span> Back to home
          </Link>
          {signedIn && (
            <form method="post" action="/api/teacher/logout">
              <input type="hidden" name="back" value={base} />
              <button type="submit" className="sp-top__out">
                Sign out
              </button>
            </form>
          )}
        </nav>
      </header>

      <main id="sp-main" className="sp-main" tabIndex={-1}>
        {signedIn ? (
          body
        ) : (
          <div className="sp-gate">
            <TeacherAside theme={theme} />
            <TeacherSignIn theme={theme} sample={demoTeacherLogin} phone={school.phones[0]} email={school.email} signedOut={!!signedOut} />
          </div>
        )}
      </main>

      <p className="sp-badge" role="note">
        <span aria-hidden className="sp-badge__dot" />
        Sample: fictional teacher and pupils
      </p>
    </div>
  );
}
