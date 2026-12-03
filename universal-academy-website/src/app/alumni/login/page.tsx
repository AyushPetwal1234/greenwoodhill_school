import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { DEMO_EMAIL, DEMO_PASSWORD, SEED_ALUMNI } from "@/content/alumni";
import { brand } from "@/content/media";
import { school } from "@/content/school";
import Avatar from "@/components/alumni/Avatar";
import LoginPanel from "@/components/alumni/LoginPanel";
import Icon from "@/components/alumni/icons";
import { currentUser } from "@/lib/alumni/auth";
import { getConcept } from "@/lib/concept-server";
import { conceptHome } from "@/lib/concept";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (await currentUser()) redirect("/alumni/portal");
  const [sp, concept] = await Promise.all([searchParams, getConcept()]);
  const join = sp.join === "1";
  const notice = sp.signedout === "1" ? "You’re signed out. See you at the next reunion." : undefined;
  const faces = SEED_ALUMNI.filter((a) => a.batch === 2016 || a.batch === 2021).slice(0, 7);

  return (
    <main id="al-main" className="al-loginpage">
      <section className="al-loginpage__art" aria-labelledby="al-login-title">
        <Link href="/alumni" className="al-brand">
          <Image src={brand.crest.src} width={34} height={35} alt="" priority />
          <span>
            <b>{school.short} Alumni</b>
            <small>{school.fullName}</small>
          </span>
        </Link>
        <span className="al-loginpage__num" aria-hidden>
          ’16
        </span>
        <div className="al-loginpage__copy">
          <p className="al-eyebrow">Alumni portal</p>
          <h1 id="al-login-title" className="al-h1">
            Welcome <em>home.</em>
          </h1>
          <p className="al-lede">Your batch, your reunions, students to mentor and opportunities from people who sat in the same classrooms.</p>
          <div className="al-loginpage__faces" aria-hidden>
            {faces.map((a) => (
              <Avatar key={a.id} id={a.id} name={a.name} size={40} ring />
            ))}
            <span className="al-mono al-dim">+ {SEED_ALUMNI.length - faces.length} demo alumni</span>
          </div>
        </div>
        <span className="al-loginpage__back">
          <Link href="/alumni" className="al-link">
            <Icon name="arrow" size={14} style={{ transform: "rotate(180deg)" }} /> Back to the alumni page
          </Link>
          <Link href={conceptHome(concept)} className="al-link">
            {concept ? "School website" : "All three directions"}
          </Link>
        </span>
      </section>
      <section className="al-loginpage__panel" aria-label="Sign in or join">
        <LoginPanel initialTab={join ? "join" : "signin"} demo={{ email: DEMO_EMAIL, password: DEMO_PASSWORD }} next={typeof sp.next === "string" ? sp.next : undefined} notice={notice} />
      </section>
    </main>
  );
}
