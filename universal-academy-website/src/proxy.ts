import { NextResponse, type NextRequest } from "next/server";
import { CONCEPT_COOKIE, conceptFromPath, isConcept } from "@/lib/concept";

/**
 * Remembers which concept (A to E) the visitor is in, so the shared alumni area can link back to
 * the right homepage and take on that concept's colours. Visiting any /a to /e page sets it;
 * so does `?from=a|b|c|d|e` on a link into /alumni. Prefetches are ignored: merely showing a link to /b
 * must not switch the concept.
 */
export function proxy(req: NextRequest) {
  const h = req.headers;
  if (h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch")) return NextResponse.next();

  const { pathname, searchParams } = req.nextUrl;
  const from = searchParams.get("from");
  const concept = conceptFromPath(pathname) ?? (pathname.startsWith("/alumni") && isConcept(from) ? from : null);
  if (!concept || req.cookies.get(CONCEPT_COOKIE)?.value === concept) return NextResponse.next();

  // Also rewrite the incoming cookie, so this very request already renders with the new concept.
  req.cookies.set(CONCEPT_COOKIE, concept);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set(CONCEPT_COOKIE, concept, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  return res;
}

export const config = {
  matcher: ["/a", "/a/:path*", "/b", "/b/:path*", "/c", "/c/:path*", "/d", "/d/:path*", "/e", "/e/:path*", "/alumni", "/alumni/:path*"],
};
