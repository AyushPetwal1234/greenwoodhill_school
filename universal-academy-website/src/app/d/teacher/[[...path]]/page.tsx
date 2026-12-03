import { redirect } from "next/navigation";

/** D has no teacher portal yet: send visitors to A's (/a/teacher). */
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  redirect(["/a/teacher", ...path].join("/"));
}
