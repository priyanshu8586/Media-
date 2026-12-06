import { z } from "zod";
import { AppError } from "@/lib/errors";
import { logEvent } from "@/lib/logger";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limit";
import { assertSameOrigin, errorResponse, okResponse, readJson, sanitizeText } from "@/lib/security/request";
import { getAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "Keep your name under 80 characters."),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  message: z
    .string()
    .trim()
    .min(10, "Write at least a sentence so we can help.")
    .max(2000, "Keep your message under 2,000 characters."),
  // Honeypot: real people never see or fill this field.
  website: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await readJson(req, schema);
    if (body.website) return okResponse({}); // silently drop bot submissions

    const limit = await rateLimit(rateLimitKey("contact", req), 3, 3600);
    if (!limit.ok) {
      throw new AppError("RATE_LIMITED", "You've sent a few messages already. Please try again later.", {
        retryAfter: limit.retryAfter,
      });
    }

    const admin = getAdminClient();
    if (!admin) {
      throw new AppError(
        "NOT_CONFIGURED",
        "The contact form isn't connected to a database on this server yet, so your message was not sent.",
      );
    }
    const { error } = await admin.from("contact_messages").insert({
      name: sanitizeText(body.name, 80),
      email: body.email.toLowerCase(),
      // eslint-disable-next-line no-control-regex
      message: body.message.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, " "),
    });
    if (error) throw new AppError("INTERNAL", "Couldn't send your message. Please try again.");
    logEvent("contact", { outcome: "ok" });
    return okResponse({});
  } catch (err) {
    return errorResponse("contact_failed", err);
  }
}
