import type { Metadata } from "next";
import CmsLive from "@/components/cms/CmsLive";
import DisclosureLive from "@/components/cms/live/DisclosureLive";
import DownloadsLive from "@/components/cms/live/DownloadsLive";
import { school } from "@/content/school";
import { disclosureMeta } from "@/content/r2/disclosure";
import { ToConfirm } from "@/components/r2";
import { FormButton } from "@/components/shared/forms/FormsProvider";
import { Shell } from "@/components/d/Chrome";
import { DemoNote, Head, Section } from "@/components/d/Bits";
import { PageHero } from "@/components/d/PageParts";
import Reveal from "@/components/d/Reveal";
import Icon from "@/components/d/icons";

export const metadata: Metadata = { title: "School information · Green Days" };

const known = (v: string) => !!v && !/to (be )?confirm/i.test(v);
/** One sentence on the affiliation that reads naturally while the CISCE code and validity are still to come. */
const AFFILIATION = known(school.affiliationNo)
  ? `CISCE school code ${school.affiliationNo}${known(disclosureMeta.affiliationValidTo.value) ? `, affiliation valid to ${disclosureMeta.affiliationValidTo.value}` : ""}.`
  : disclosureMeta.affiliationValidTo.note;

export default function Page() {
  return (
    <CmsLive>
    <Shell>
      <PageHero
        tone="sand"
        crumb="School information"
        kicker={disclosureMeta.format}
        title={<>School information, <em>in the open</em></>}
        lead={`Affiliated to the CISCE, New Delhi: ICSE in Class X and ISC in Class XII. ${AFFILIATION}`}
        photos={["cbse-certificate", "campus-grounds"]}
      >
        <a href="#table" className="d-btn d-btn--orange d-btn--lg">Open the details <Icon name="arrow" size={18} /></a>
        <a href="#tc" className="d-btn d-btn--line d-btn--lg">Transfer certificate</a>
      </PageHero>

      <Section id="table" className="d-disc">
        <Reveal><DisclosureLive /></Reveal>
        <p className="d-fine">Details are being confirmed with the school. Anything marked “to confirm” is not final.</p>
      </Section>

      <Section id="tc" className="d-tc">
        <Head kicker="Transfer certificate" title={<>Need a <em>TC?</em></>} />
        <Reveal className="d-tc__body">
          <p>A transfer certificate carries a child&rsquo;s personal details, so TCs are not published on this website. To ask for one, or to check a TC number, contact the school office.</p>
          <p className="d-fine">The request steps and the time it takes will be added once the school confirms them. <ToConfirm className="d-tag" /></p>
          <div className="d-ctas">
            <FormButton kind="contact" className="d-btn d-btn--orange">Contact the office</FormButton>
            <a href={`tel:+${school.phones[0].replace(/\D/g, "")}`} className="d-btn d-btn--line"><Icon name="phone" size={18} /> {school.phones[0]}</a>
          </div>
        </Reveal>
      </Section>

      <Section id="downloads" className="d-dl">
        <Head kicker="Downloads" title={<>Syllabus and <em>book list</em></>} sub="Public documents for the 2026–27 session." />
        <Reveal>
          <DownloadsLive variant="d" />
        </Reveal>
      </Section>
      <div className="d-wrap"><DemoNote /></div>
    </Shell>
    </CmsLive>
  );
}
