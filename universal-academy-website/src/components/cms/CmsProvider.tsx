"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Credential } from "@/content/r2/credentials";
import type { House, VoicePost } from "@/content/r2/voices";

export type CmsData = {
  events: { id: string; date: string; day: string; month: string; title: string; kind: string; detail: string; href: string | null }[];
  week: { week: number; range: string; note: string; days: { day: string; date: string; title: string; who: string; image: string; src: string; alt: string }[] };
  voices: { posts: VoicePost[]; writer: { month: string; author: string; house: string; reason: string; picked: string; postId?: string }; houses: House[] };
  credentials: Credential[];
};

const Ctx = createContext<CmsData | null>(null);

/** Live school content for client components below it. Without a provider they fall back to the static content. */
export function CmsProvider({ data, children }: { data: CmsData; children: ReactNode }) {
  return <Ctx.Provider value={data}>{children}</Ctx.Provider>;
}
export const useCms = () => useContext(Ctx);
