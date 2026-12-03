import { guard, jsonBody } from "@/lib/cms/api";
import { logActivity } from "@/lib/cms/activity";
import { saveEnquiry } from "@/lib/cms/enquiries";

export const runtime = "nodejs";

export const PUT = (req: Request, { params }: { params: Promise<{ ref: string }> }) =>
  guard(req, async (user) => {
    const { ref } = await params;
    const m = await saveEnquiry(ref, await jsonBody(req), user.name);
    await logActivity(user.name, `enquiry marked ${m.status}`, ref);
    return { meta: m };
  });
