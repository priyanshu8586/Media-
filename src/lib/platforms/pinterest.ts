import { AppError } from "../errors";
import { serverEnv } from "../env";
import { safeFetch } from "../security/ssrf";
import { safeHttpsUrl, sanitizeText } from "../security/request";
import { isPinterestHost, pinIdFromUrl, type ParsedMediaUrl } from "../security/url";
import type { RawFormat, RawMedia } from "../types";

/**
 * Pinterest: pin details through the official Pinterest API v5 (GET /v5/pins/{id}).
 * Image files are offered only when the API itself returns media URLs for the pin
 * under the configured access token. Video pins are link-only.
 *
 * NOTE: response field names follow Pinterest's public v5 documentation. They have
 * not been verified against a live approved app in this repository's test suite.
 */

export const pinterestConfigured = () => Boolean(serverEnv.pinterestAccessToken);

/** Hosts the download proxy may fetch Pinterest media from. */
export const isPinterestCdnHost = (host: string) => host === "pinimg.com" || host.endsWith(".pinimg.com");

interface PinImage {
  url?: string;
  width?: number;
  height?: number;
}
interface PinResponse {
  title?: string | null;
  description?: string | null;
  board_owner?: { username?: string };
  media?: {
    media_type?: string;
    cover_image_url?: string;
    images?: Record<string, PinImage>;
  };
}

function mimeFromUrl(url: string): string | undefined {
  const ext = new URL(url).pathname.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    default:
      return undefined;
  }
}

/** Resolve a pin.it short link to a numeric pin id, revalidating every redirect hop. */
async function resolveShortLink(short: string): Promise<string> {
  const { res, finalUrl } = await safeFetch(new URL(short), {
    method: "GET",
    isAllowedHost: (h) => isPinterestHost(h),
    maxRedirects: 4,
    timeoutMs: 8000,
  });
  res.resume();
  const id = pinIdFromUrl(finalUrl);
  if (!id) {
    throw new AppError("NOT_FOUND", "That Pinterest short link doesn't lead to a single pin.");
  }
  return id;
}

export async function analyzePinterest(parsed: ParsedMediaUrl): Promise<RawMedia> {
  const token = serverEnv.pinterestAccessToken;
  if (!token) {
    throw new AppError(
      "NOT_CONFIGURED",
      "Pinterest lookups aren't set up on this server yet (PINTEREST_ACCESS_TOKEN is missing).",
    );
  }
  const pinId = parsed.needsResolve ? await resolveShortLink(parsed.url) : parsed.id;
  if (!pinId) throw new AppError("INVALID_URL", "That Pinterest link isn't valid.");
  const canonical = `https://www.pinterest.com/pin/${pinId}/`;

  let res: Response;
  try {
    res = await fetch(`https://api.pinterest.com/v5/pins/${encodeURIComponent(pinId)}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new AppError("UPSTREAM", "Pinterest didn't respond. Please try again in a moment.");
  }
  if (res.status === 401) {
    throw new AppError("NOT_CONFIGURED", "Pinterest rejected this server's access token. Check PINTEREST_ACCESS_TOKEN.");
  }
  if (res.status === 404 || res.status === 403) {
    throw new AppError(
      "NOT_FOUND",
      "Pinterest's API can't return that pin with this server's access. It may be private, removed, or outside the access Pinterest approved for this app.",
    );
  }
  if (res.status === 429) {
    throw new AppError("RATE_LIMITED", "Pinterest is rate limiting this server. Try again in a few minutes.", {
      retryAfter: 120,
    });
  }
  if (!res.ok) throw new AppError("UPSTREAM", "Pinterest returned an error. Please try again later.");

  const pin = (await res.json()) as PinResponse;
  const media = pin.media;
  const images = Object.values(media?.images ?? {})
    .filter((i): i is Required<Pick<PinImage, "url">> & PinImage => typeof i.url === "string")
    .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));

  const thumb = safeHttpsUrl(media?.cover_image_url) ?? safeHttpsUrl(images[0]?.url);
  const creator = pin.board_owner?.username ? sanitizeText(pin.board_owner.username, 100) : undefined;
  const title = sanitizeText(pin.title || pin.description || "", 200) || "Untitled pin";
  const base = { platform: "pinterest" as const, sourceUrl: canonical, title, creator, thumbnailUrl: thumb };

  if (media?.media_type && media.media_type !== "image") {
    return {
      ...base,
      downloadStatus: "link_only",
      downloadNote:
        "Pinterest's API doesn't return the video file for this pin, so MediaVault links to the original instead.",
      formats: [],
    };
  }

  const formats: RawFormat[] = [];
  for (const img of images) {
    const url = safeHttpsUrl(img.url);
    if (!url || !isPinterestCdnHost(new URL(url).hostname)) continue;
    const mimeType = mimeFromUrl(url);
    if (!mimeType) continue;
    const size = img.width && img.height ? `${img.width} × ${img.height}` : "Image";
    formats.push({
      id: `img-${img.width ?? formats.length}`,
      label: size,
      kind: "image",
      mimeType,
      width: img.width,
      height: img.height,
      url,
    });
  }

  if (formats.length === 0) {
    return {
      ...base,
      downloadStatus: "link_only",
      downloadNote: "Pinterest's API didn't return a downloadable image for this pin, so MediaVault links to the original instead.",
      formats: [],
    };
  }
  return {
    ...base,
    downloadStatus: "available",
    downloadNote:
      "These image files were returned by Pinterest's official API. Only download images you own or have permission to use.",
    formats,
  };
}
