import { bricolage, cormorant, petrona } from "@/fonts";
import Overview, { type SampleLogins } from "@/components/overview/Overview";
import { demoLogin, demoStudent } from "@/content/student-demo";
import { demoTeacher, demoTeacherLogin } from "@/content/teacher-demo";
import { ADMIN } from "@/lib/cms/auth";
import { DEMO_EMAIL, DEMO_PASSWORD, SEED_ALUMNI } from "@/content/alumni";

/** Start page for the presentation: the three concepts, each a complete site, plus the sample logins. */
export default function Home() {
  const alum = SEED_ALUMNI.find((a) => a.email === DEMO_EMAIL);
  // Server-side import, passed down as props (same as the portals' "Use sample …" buttons do).
  const logins: SampleLogins = {
    student: { who: `${demoStudent.name}, Class ${demoStudent.cls}-${demoStudent.section}`, fields: [["School code", demoLogin.schoolCode], ["Admission no.", demoLogin.admissionNo], ["Password", demoLogin.password]] },
    staff: { who: demoTeacher.name, fields: [["Staff ID", demoTeacherLogin.staffId], ["Password", demoTeacherLogin.password]] },
    // The admin password is never shown here: locally it is in docs/CMS_DEMO.md, on Cloudflare it is a Worker secret.
    admin: { who: `${ADMIN.name}, ${ADMIN.role}`, fields: [["Username", "admin"], ["Password", "set by the school"]] },
    alumni: { who: alum ? `${alum.name}, Class of ${alum.batch}` : "Sample alumnus", fields: [["Email", DEMO_EMAIL], ["Password", DEMO_PASSWORD]] },
  };
  return (
    <div className={`${petrona.variable} ${bricolage.variable} ${cormorant.variable}`}>
      <Overview logins={logins} />
    </div>
  );
}
