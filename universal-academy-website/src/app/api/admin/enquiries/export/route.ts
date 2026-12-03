import { guard } from "@/lib/cms/api";
import { enquiriesCsv } from "@/lib/cms/enquiries";

export const runtime = "nodejs";

export const GET = (req: Request) =>
  guard(req, async () => new Response("﻿" + (await enquiriesCsv()), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="ghs-enquiries.csv"', "Cache-Control": "no-store" } }));
