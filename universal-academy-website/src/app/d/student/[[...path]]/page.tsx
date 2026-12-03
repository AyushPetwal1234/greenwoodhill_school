import { redirect } from "next/navigation";

/** D has no student portal yet: send visitors to A's (/a/student). */
export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  redirect(["/a/student", ...path].join("/"));
}
