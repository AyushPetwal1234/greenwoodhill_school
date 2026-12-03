import CmsLive from "@/components/cms/CmsLive";
import { ToConfirm } from "@/components/r2";
import DisclosureLive from "@/components/cms/live/DisclosureLive";
import DownloadsLive from "@/components/cms/live/DownloadsLive";
import Shell from "@/components/e/Chrome";
import Reveal from "@/components/e/Reveal";
import { SectionHead } from "@/components/e/Sections";
import { SubHero } from "@/components/e/SubParts";
import OpenForm from "@/components/e/OpenForm";
import { fees } from "@/content/r2/admissions";
import { school } from "@/content/school";

export const metadata = { title: `Mandatory Disclosure · ${school.fullName}` };

export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <SubHero image="library" slot="e-disc-hero" crumb="Mandatory Disclosure" kicker="Public disclosure" title="The school's information, in one place." lede={`General information, documents, results, staff and infrastructure, published by ${school.name}. Anything not yet supplied by the school is marked.`}>
        <a href="#tc" className="e-btn e-btn--glass">Transfer certificate</a>
      </SubHero>
      <Reveal>
        <section className="e-wrap"><DisclosureLive /></section>

        <section id="fees" className="e-wrap" aria-labelledby="fee-h">
          <SectionHead kicker="Fees" title={`Fees ${school.admissionsOpen}`} id="fee-h" lede="The school has not published its fee card yet; fees depend on the class." />
          <div className="panel" data-r>
            <table className="fee">
              <tbody>
                <tr><th scope="row">Registration fee</th><td>{fees.display.registration} <ToConfirm status={fees.status} /></td></tr>
                <tr><th scope="row">Admission fee</th><td>{fees.display.admission} <ToConfirm status={fees.status} /></td></tr>
                <tr><th scope="row">Caution money</th><td>{fees.display.cautionRefundable} <ToConfirm status={fees.status} /></td></tr>
                <tr><th scope="row">Annual fees, by class</th><td>{fees.annualEstimate.text} <ToConfirm status={fees.annualEstimate.status} label="estimate, to confirm" /></td></tr>
              </tbody>
            </table>
            <p className="demo-note">{fees.rules.join(" ")}</p>
          </div>
        </section>

        <section id="tc" className="e-wrap" aria-labelledby="tc-h">
          <SectionHead kicker="Transfer certificate" title="How to ask for a TC" id="tc-h" />
          <div className="panel panel--tint" data-r>
            <p>Transfer certificates are issued by the school office on a written request from a parent or guardian. They are never published online, because they hold a child&apos;s personal details.</p>
            <p style={{ marginTop: 10 }}>Processing time and the form to use are to come from the school. <ToConfirm status="to-confirm" /></p>
            <div style={{ marginTop: 14 }}><OpenForm kind="contact" className="e-btn--green">Ask the office about a TC</OpenForm></div>
          </div>
        </section>

        <section id="downloads" className="e-wrap" aria-labelledby="dl-h">
          <SectionHead kicker="Downloads" title="Syllabus and book list" id="dl-h" lede={`${school.board} syllabus for ${school.boardExams}. Documents are to come from the school.`} />
          <DownloadsLive variant="e" />
        </section>
        <p className="e-wrap demo-note">Demo · sample data.</p>
      </Reveal>
    </Shell>
    </CmsLive>
  );
}
