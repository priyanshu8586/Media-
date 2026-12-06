import { createHmac } from "node:crypto";
import { serverEnv } from "../env";
import { getAdminClient } from "../supabase/admin";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfter: number;
}

/* In-memory fallback: fine for local development and a single server process.
 * On Vercel (many short-lived instances) the Supabase-backed limiter below is
 * what actually enforces limits, so configure SUPABASE_SERVICE_ROLE_KEY. */
const memory = new Map<string, { count: number; resetAt: number }>();

function memoryLimit(key: string, max: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  if (memory.size > 5000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, remaining: max - 1, retryAfter: 0 };
  }
  entry.count += 1;
  const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  return entry.count > max
    ? { ok: false, remaining: 0, retryAfter }
    : { ok: true, remaining: max - entry.count, retryAfter: 0 };
}

export async function rateLimit(
  key: string,
  max: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const admin = getAdminClient();
  if (admin) {
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSec,
    });
    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      if (row && typeof row.allowed === "boolean") {
        return {
          ok: row.allowed,
          remaining: Number(row.remaining ?? 0),
          retryAfter: Number(row.retry_after ?? 0),
        };
      }
    }
    // Database unreachable: degrade to the in-memory limiter rather than failing open.
  }
  return memoryLimit(key, max, windowSec);
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Rate-limit key: scope + salted HMAC of the IP, so raw addresses are never stored. */
export function rateLimitKey(scope: string, req: Request): string {
  const salt = serverEnv.ipHashSalt ?? "dev-only-salt";
  const digest = createHmac("sha256", salt).update(getClientIp(req)).digest("hex").slice(0, 32);
  return `${scope}:${digest}`;
}
