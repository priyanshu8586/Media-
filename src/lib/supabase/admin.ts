import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "../env";

let cached: SupabaseClient | null = null;

/**
 * Service-role client. Server only: bypasses Row Level Security, so it is used
 * solely for rate limiting, the contact form and account deletion.
 * Returns null when Supabase is not configured.
 */
export function getAdminClient(): SupabaseClient | null {
  const url = serverEnv.supabaseUrl;
  const key = serverEnv.supabaseServiceRoleKey;
  if (!url || !key) return null;
  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
