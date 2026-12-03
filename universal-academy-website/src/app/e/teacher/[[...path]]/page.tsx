import { redirect } from "next/navigation";

/** E has no teacher portal yet: send visitors to B's (/b/teacher). */
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  redirect(["/b/teacher", ...path].join("/"));
}
