import { z } from "zod";
import { AppError } from "@/lib/errors";
import { assertSameOrigin, errorResponse, okResponse, readJson } from "@/lib/security/request";
import { getAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ confirm: z.literal("DELETE", { errorMap: () => ({ message: "Type DELETE to confirm." }) }) });

/** Permanently deletes the signed-in account. History and settings cascade-delete in the database. */
export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const { supabase, user } = await getCurrentUser();
    if (!supabase || !user) throw new AppError("UNAUTHORIZED", "Sign in to delete your account.");
    await readJson(req, schema);

    const admin = getAdminClient();
    if (!admin) throw new AppError("NOT_CONFIGURED", "Account deletion isn't configured on this server.");
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new AppError("INTERNAL", "Couldn't delete your account. Please try again.");
    await supabase.auth.signOut();
    return okResponse({});
  } catch (err) {
    return errorResponse("account_failed", err);
  }
}
