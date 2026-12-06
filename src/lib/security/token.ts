import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "../errors";
import { serverEnv } from "../env";
import type { PlatformId } from "../types";

/**
 * A download token is an HMAC-signed, short-lived claim that says
 * "MediaVault's own analysis returned this exact media URL". The download
 * route only ever fetches URLs found inside a valid token, so clients can
 * never ask the server to fetch an arbitrary address.
 */
export interface DownloadClaims {
  /** Media file URL on an allow-listed CDN. */
  u: string;
  /** Suggested file name. */
  fn: string;
  /** Expected MIME type. */
  mt: string;
  pl: PlatformId;
  /** Title, creator, thumbnail, duration, canonical source URL, format label: for history. */
  ti: string;
  cr?: string;
  th?: string;
  du?: number;
  src: string;
  lb: string;
  /** Expiry, unix seconds. */
  exp: number;
}

const TTL_SECONDS = 15 * 60;

function secret(): string {
  const s = serverEnv.downloadTokenSecret;
  if (!s || s.length < 16) {
    throw new AppError(
      "NOT_CONFIGURED",
      "Downloads are not configured on this server (DOWNLOAD_TOKEN_SECRET is missing).",
    );
  }
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signDownloadToken(claims: Omit<DownloadClaims, "exp">, now = Date.now()): string {
  const full: DownloadClaims = { ...claims, exp: Math.floor(now / 1000) + TTL_SECONDS };
  const payload = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyDownloadToken(token: string, now = Date.now()): DownloadClaims {
  const invalid = new AppError("FORBIDDEN", "This download link is invalid or has expired. Analyze the link again.");
  if (typeof token !== "string" || token.length > 6000) throw invalid;
  const dot = token.indexOf(".");
  if (dot <= 0) throw invalid;
  const payload = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1), "base64url");
  const expected = Buffer.from(sign(payload), "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw invalid;

  let claims: DownloadClaims;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw invalid;
  }
  if (typeof claims.u !== "string" || typeof claims.exp !== "number") throw invalid;
  if (claims.exp * 1000 < now) throw invalid;
  return claims;
}
