import Image from "next/image";
import Link from "next/link";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import { DEMO_STUDENT_ID, demoLogin, demoStudent } from "@/content/student-demo";
import { getLms } from "@/lib/lms/store";
import { studentLmsView } from "@/components/lms/student/pages";
import { getSession, requestTime } from "./server/session";
import { getHomeworkDone } from "./server/store";
import { THEMES, type Theme } from "./themes";
import { alumniHref } from "@/lib/concept";
import SignIn from "./SignIn";
import Dashboard from "./Dashboard";
import Aside from "./Aside";
import VoicesWrite from "./VoicesWrite";
import "./student.css";
import "./bento.css";
import "@/components/teacher/teacher.css";

/**
 * The student portal for one direction. Server component: reads the signed session cookie and only
 * renders the dashboard (and its data) when it is valid. Visuals come from student-{theme}.css.
 */
export default async function StudentPage({ theme, signedOut, path = [] }: { theme: Theme; signedOut?: boolean; path?: string[] }) {
  const session = await getSession();
  const signedIn = session?.sub === DEMO_STUDENT_ID;
  const copy = THEMES[theme];
  const done = signedIn ? await getHomeworkDone(DEMO_STUDENT_ID) : {};
  const lms = signedIn ? await getLms() : null;
  const base = `/${theme}/student`;
  const now = requestTime();
  const cls = `${demoStudent.cls}-${demoStudent.section}`;
  const voicesBody = signedIn && path.length === 1 && path[0] === "voices" ? <VoicesWrite base={base} /> : null;
  const lmsBody = lms && path.length && !voicesBody ? studentLmsView({ theme, s: lms, now, base, me: DEMO_STUDENT_ID, cls, first: demoStudent.first }, path) : null;

  return (
    <div className={`sp sp--${theme}`} data-state={signedIn ? "in" : "out"}>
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
          <nav className="tp-nav" aria-label="Student portal">
            <Link href={base} className={`tp-nav__a${path.length ? "" : " is-on"}`} aria-current={path.length ? undefined : "page"}>
              Dashboard
            </Link>
            <Link href={`${base}/classes`} className={`tp-nav__a${path.length && !voicesBody ? " is-on" : ""}`} aria-current={path.length && !voicesBody ? "page" : undefined}>
              My classes
            </Link>
            <Link href={`${base}/voices`} className={`tp-nav__a${voicesBody ? " is-on" : ""}`} aria-current={voicesBody ? "page" : undefined}>
              Write for Student Voices
            </Link>
            <Link href={alumniHref(theme, "/alumni#mentoring")} className="tp-nav__a" title="Ask a former student about careers, colleges and exams">
              Alumni mentors
            </Link>
          </nav>
        )}
        <nav className="sp-top__nav" aria-label="Portal">
          <Link href={copy.home} className="sp-top__back">
            <span aria-hidden>←</span> Back to home
          </Link>
          {signedIn && (
            <form method="post" action="/api/student/logout">
              <input type="hidden" name="back" value={`/${theme}/student`} />
              <button type="submit" className="sp-top__out">
                Sign out
              </button>
            </form>
          )}
        </nav>
      </header>

      <main id="sp-main" className="sp-main" tabIndex={-1}>
        {signedIn ? (
          (voicesBody ?? lmsBody ?? <Dashboard theme={theme} done={done} now={now} lms={lms!} />)
        ) : (
          <div className="sp-gate">
            <Aside theme={theme} />
            <SignIn
              theme={theme}
              demo={demoLogin}
              phone={school.phones[0]}
              email={school.email}
              signedOut={!!signedOut}
            />
          </div>
        )}
      </main>

      <p className="sp-badge" role="note">
        <span aria-hidden className="sp-badge__dot" />
        Sample: fictional student and marks
      </p>
    </div>
  );
}
