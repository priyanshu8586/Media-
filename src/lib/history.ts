import type { SupabaseClient } from "@supabase/supabase-js";
import type { HistoryRow } from "./types";

export type NewHistoryRow = Omit<HistoryRow, "id" | "created_at">;

/**
 * Save an activity row for a signed-in user (Row Level Security applies, because
 * `supabase` is the user's own cookie-bound client). Respects the user's
 * "save history" setting and skips duplicates from the last 10 minutes.
 * Best effort: failures never break the request that triggered them.
 */
export async function recordHistory(
  supabase: SupabaseClient,
  userId: string,
  row: NewHistoryRow,
): Promise<void> {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("save_history")
      .eq("id", userId)
      .maybeSingle();
    if (profile && profile.save_history === false) return;

    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("media_history")
      .select("id")
      .eq("user_id", userId)
      .eq("source_url", row.source_url)
      .eq("action", row.action)
      .eq("format_label", row.format_label ?? "")
      .gte("created_at", since)
      .limit(1);
    if (recent && recent.length > 0) return;

    await supabase.from("media_history").insert({
      user_id: userId,
      ...row,
      format_label: row.format_label ?? "",
    });
  } catch {
    /* history is a convenience; ignore failures */
  }
}
