import { AppError } from "../errors";
import { serverEnv } from "../env";
import { safeHttpsUrl } from "../security/request";
import type { ParsedMediaUrl } from "../security/url";
import type { RawMedia } from "../types";

/**
 * YouTube: metadata through the official YouTube Data API v3 (videos.list).
 * YouTube offers no API for downloading other people's videos, so this module
 * never returns formats. It reports the limitation and links to the original.
 */

export const youtubeConfigured = () => Boolean(serverEnv.youtubeApiKey);

/** Parse an ISO 8601 duration such as PT1H2M3S into seconds. */
export function parseIsoDuration(iso: string | undefined): number | undefined {
  if (!iso) return undefined;
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso);
  if (!m) return undefined;
  const [, d, h, min, s] = m.map((x) => (x ? Number(x) : 0));
  const total = d * 86400 + h * 3600 + min * 60 + s;
  return total > 0 ? total : undefined;
}

interface YouTubeVideosResponse {
  items?: Array<{
    snippet?: {
      title?: string;
      channelTitle?: string;
      thumbnails?: Record<string, { url?: string }>;
    };
    contentDetails?: { duration?: string };
  }>;
}

export async function analyzeYouTube(parsed: ParsedMediaUrl): Promise<RawMedia> {
  const key = serverEnv.youtubeApiKey;
  if (!key) {
    throw new AppError(
      "NOT_CONFIGURED",
      "YouTube lookups aren't set up on this server yet (YOUTUBE_API_KEY is missing).",
    );
  }
  if (!parsed.id) throw new AppError("INVALID_URL", "That YouTube link isn't valid.");

  const endpoint = new URL("https://www.googleapis.com/youtube/v3/videos");
  endpoint.searchParams.set("part", "snippet,contentDetails");
  endpoint.searchParams.set("id", parsed.id);
  endpoint.searchParams.set("key", key);

  let res: Response;
  try {
    res = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    throw new AppError("UPSTREAM", "YouTube didn't respond. Please try again in a moment.");
  }
  if (res.status === 403 || res.status === 400) {
    throw new AppError(
      "NOT_CONFIGURED",
      "YouTube rejected this server's API key or quota. Check YOUTUBE_API_KEY and quota in Google Cloud Console.",
    );
  }
  if (!res.ok) throw new AppError("UPSTREAM", "YouTube returned an error. Please try again later.");

  const data = (await res.json()) as YouTubeVideosResponse;
  const item = data.items?.[0];
  if (!item?.snippet?.title) {
    throw new AppError(
      "NOT_FOUND",
      "YouTube has no public video at that link. It may be private, removed, or the link may be wrong.",
    );
  }

  const thumbs = item.snippet.thumbnails ?? {};
  const thumb =
    thumbs.maxres?.url ?? thumbs.standard?.url ?? thumbs.high?.url ?? thumbs.medium?.url ?? thumbs.default?.url;

  return {
    platform: "youtube",
    sourceUrl: parsed.url,
    title: item.snippet.title,
    creator: item.snippet.channelTitle,
    durationSeconds: parseIsoDuration(item.contentDetails?.duration),
    thumbnailUrl: safeHttpsUrl(thumb),
    downloadStatus: "link_only",
    downloadNote:
      "YouTube doesn't offer an authorized way to download other people's videos, so MediaVault links to the original instead. If this is your own video, you can download it from YouTube Studio.",
    formats: [],
  };
}
