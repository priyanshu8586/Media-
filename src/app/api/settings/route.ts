import { z } from "zod";
import { AppError } from "@/lib/errors";
import { assertSameOrigin, errorResponse, okResponse, readJson, sanitizeText } from "@/lib/security/request";
import { getCurrentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z
  .object({
    theme: z.enum(["dark", "light", "system"]).optional(),
    save_history: z.boolean().optional(),
    display_name: z.string().max(60, "Keep your display name under 60 characters.").optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update.");

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    const { supabase, user } = await getCurrentUser();
    if (!supabase || !user) throw new AppError("UNAUTHORIZED", "Sign in to change your settings.");

    const body = await readJson(req, schema);
    const update: Record<string, unknown> = {};
    if (body.theme !== undefined) update.theme = body.theme;
    if (body.save_history !== undefined) update.save_history = body.save_history;
    if (body.display_name !== undefined) update.display_name = sanitizeText(body.display_name, 60) || null;

    // Upsert so accounts created before the signup trigger existed still get a profile row.
    const { error } = await supabase.from("profiles").upsert({ id: user.id, ...update });
    if (error) throw new AppError("INTERNAL", "Couldn't save your settings.");
    return okResponse({});
  } catch (err) {
    return errorResponse("settings_failed", err);
  }
}
