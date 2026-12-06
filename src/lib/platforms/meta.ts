import { AppError } from "../errors";
import { serverEnv } from "../env";

/** Shared client for Meta's Graph API oEmbed endpoints (Instagram and Facebook). */

export const metaConfigured = () => Boolean(serverEnv.metaAppId && serverEnv.metaAppSecret);

export interface OEmbedResponse {
  author_name?: string;
  author_url?: string;
  title?: string;
  thumbnail_url?: string;
  provider_name?: string;
}

const APPROVAL_HINT =
  "Meta rejected the request. Your Meta app needs the “oEmbed Read” feature approved through App Review, and META_APP_ID / META_APP_SECRET must be correct.";

export async function metaOEmbed(
  endpoint: "instagram_oembed" | "oembed_video" | "oembed_post",
  url: string,
): Promise<OEmbedResponse> {
  const id = serverEnv.metaAppId;
  const secret = serverEnv.metaAppSecret;
  if (!id || !secret) {
    throw new AppError(
      "NOT_CONFIGURED",
      "Instagram and Facebook lookups aren't set up on this server yet (META_APP_ID and META_APP_SECRET are missing).",
    );
  }

  const api = new URL(`https://graph.facebook.com/v21.0/${endpoint}`);
  api.searchParams.set("url", url);
  api.searchParams.set("access_token", `${id}|${secret}`);

  let res: Response;
  try {
    res = await fetch(api, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    throw new AppError("UPSTREAM", "Meta didn't respond. Please try again in a moment.");
  }

  if (res.ok) return (await res.json()) as OEmbedResponse;

  let code: number | undefined;
  try {
    const body = (await res.json()) as { error?: { code?: number } };
    code = body.error?.code;
  } catch {
    /* non-JSON error body */
  }

  if (code === 4 || code === 17 || code === 32 || code === 613) {
    throw new AppError("RATE_LIMITED", "Meta is rate limiting this server. Try again in a few minutes.", {
      retryAfter: 120,
    });
  }
  if (code === 10 || code === 190 || code === 200 || code === 3) {
    throw new AppError("NOT_CONFIGURED", APPROVAL_HINT);
  }
  if (code === 100 || res.status === 400 || res.status === 404) {
    throw new AppError(
      "NOT_FOUND",
      "Meta has no public embeddable content at that link. It may be private, removed, or not supported for embedding.",
    );
  }
  throw new AppError("UPSTREAM", "Meta returned an error. Please try again later.");
}
