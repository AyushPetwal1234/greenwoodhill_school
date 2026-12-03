import { listEvents, listNotices } from "./content";
import { completeness, liveDisclosure } from "./disclosure";
import { listEnquiries } from "./enquiries";
import { listDocs } from "./documents";
import { today } from "./store";
import { listVoices } from "./voices";

/** Counts and the "needs attention" lists for the dashboard and the sidebar badges. */
export async function attention() {
  const t = today();
  const [voices, notices, events, sections, enq, docs] = await Promise.all([listVoices(), listNotices(), listEvents(), liveDisclosure(), listEnquiries(), listDocs()]);
  const c = completeness(sections);
  const expiredNotices = notices.filter((n) => n.status === "published" && n.expiresAt && n.expiresAt < t);
  const expiredEvents = events.filter((e) => e.status === "published" && ((e.endDate || e.date) < t || (e.expiresAt && e.expiresAt < t)));
  return {
    pending: voices.filter((v) => v.status === "pending").length,
    newEnquiries: enq.filter((e) => e.meta.status === "new").length,
    missingDocs: c.missingDoc.length,
    missingDoc: c.missingDoc, // rows still without a document
    completeness: c,
    expiredNotices,
    expiredEvents,
    counts: {
      documents: docs.length,
      notices: notices.filter((n) => n.status === "published" && (!n.expiresAt || n.expiresAt >= t)).length,
      events: events.filter((e) => e.status === "published" && (e.endDate || e.date) >= t).length,
      voices: voices.filter((v) => v.status === "published").length,
      enquiries: enq.length,
    },
  };
}
