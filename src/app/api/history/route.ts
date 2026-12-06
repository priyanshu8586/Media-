import { AppError } from "@/lib/errors";
import { assertSameOrigin, errorResponse, okResponse } from "@/lib/security/request";
import { getCurrentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** DELETE /api/history?id=<uuid> removes one row; with no id it clears all of the user's history. */
export async function DELETE(req: Request) {
  try {
    assertSameOrigin(req);
    const { supabase, user } = await getCurrentUser();
    if (!supabase || !user) throw new AppError("UNAUTHORIZED", "Sign in to manage your history.");

    const id = new URL(req.url).searchParams.get("id");
    let query = supabase.from("media_history").delete().eq("user_id", user.id);
    if (id !== null) {
      if (!UUID.test(id)) throw new AppError("BAD_REQUEST", "That history item id isn't valid.");
      query = query.eq("id", id);
    }
    const { error } = await query;
    if (error) throw new AppError("INTERNAL", "Couldn't update your history.");
    return okResponse({});
  } catch (err) {
    return errorResponse("history_failed", err);
  }
}
