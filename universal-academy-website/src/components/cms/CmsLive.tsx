import type { ReactNode } from "react";
import { getPublicCms } from "@/lib/cms/public";
import { CmsProvider } from "./CmsProvider";

/**
 * Wrap a page's content in this to make it read the school's live content (events, this week, student posts,
 * house points, credentials). Rendering it makes the page dynamic; pages without it stay static.
 */
export default async function CmsLive({ children }: { children: ReactNode }) {
  const c = await getPublicCms();
  return <CmsProvider data={{ events: c.events, week: c.week, voices: c.voices, credentials: c.credentials }}>{children}</CmsProvider>;
}
