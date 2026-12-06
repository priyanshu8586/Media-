import net from "node:net";
import { AppError } from "../errors";
import type { PlatformId } from "../types";

export interface ParsedMediaUrl {
  platform: PlatformId;
  /** Normalised URL we are willing to send to an official API. */
  url: string;
  /** Platform-specific content id (video id, shortcode, pin id). */
  id?: string;
  kind?: "video" | "post" | "reel" | "photo" | "pin";
  /** True for short links (pin.it) that must be resolved to find the pin id. */
  needsResolve?: boolean;
}

const MAX_LENGTH = 2048;

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);
const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com", "instagr.am"]);
const FACEBOOK_HOSTS = new Set([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
  "fb.watch",
]);
const PINTEREST_HOST_RE =
  /^(?:(?:[a-z]{2,3}|www)\.)?pinterest\.(?:com|co\.uk|com\.au|com\.mx|ca|de|fr|es|it|jp|ph|at|ch|cl|se|ie|nz)$/;

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const IG_CODE_RE = /^[A-Za-z0-9_-]{5,30}$/;
const PIN_SHORT_RE = /^[A-Za-z0-9]{3,20}$/;
const PIN_PATH_RE = /^\/pin\/(?:[^/]*--)?(\d{5,25})\/?$/;

export const isPinterestHost = (host: string) =>
  host === "pin.it" || PINTEREST_HOST_RE.test(host);

/** Parse and normalise raw user input into a URL object, or throw INVALID_URL. */
export function parseUserUrl(raw: unknown): URL {
  if (typeof raw !== "string") {
    throw new AppError("INVALID_URL", "Paste a link to continue.");
  }
  let input = raw.trim();
  if (input.length === 0) throw new AppError("INVALID_URL", "Paste a link to continue.");
  if (input.length > MAX_LENGTH) {
    throw new AppError("INVALID_URL", "That link is too long to be a media link.");
  }
  // Reject whitespace and control characters inside the link.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\s]/.test(input)) {
    throw new AppError("INVALID_URL", "That doesn't look like a single link. Check for extra spaces.");
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) input = `https://${input}`;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new AppError("INVALID_URL", "That doesn't look like a valid link.");
  }
  if (url.protocol !== "https:") {
    throw new AppError("INVALID_URL", "Only https links are supported.");
  }
  if (url.username || url.password) {
    throw new AppError("INVALID_URL", "Links containing credentials are not accepted.");
  }
  if (url.port && url.port !== "443") {
    throw new AppError("INVALID_URL", "Links with custom ports are not accepted.");
  }
  const host = url.hostname.replace(/\.$/, "").toLowerCase();
  if (net.isIP(host) || host.startsWith("[")) {
    throw new AppError("INVALID_URL", "Links to IP addresses are not accepted.");
  }
  url.hostname = host;
  url.hash = "";
  return url;
}

export function parseMediaUrl(raw: unknown): ParsedMediaUrl {
  const url = parseUserUrl(raw);
  const host = url.hostname;
  const segments = url.pathname.split("/").filter(Boolean);

  if (YOUTUBE_HOSTS.has(host)) return parseYouTube(url, host, segments);
  if (INSTAGRAM_HOSTS.has(host)) return parseInstagram(segments);
  if (FACEBOOK_HOSTS.has(host)) return parseFacebook(url, host, segments);
  if (isPinterestHost(host)) return parsePinterest(host, segments);

  throw new AppError(
    "UNSUPPORTED_PLATFORM",
    "MediaVault supports YouTube, Instagram, Facebook and Pinterest links.",
  );
}

function parseYouTube(url: URL, host: string, seg: string[]): ParsedMediaUrl {
  let id: string | null = null;
  if (host === "youtu.be") id = seg[0] ?? null;
  else if (seg[0] === "watch") id = url.searchParams.get("v");
  else if (["shorts", "live", "embed", "v"].includes(seg[0] ?? "")) id = seg[1] ?? null;

  if (!id) {
    throw new AppError(
      "UNSUPPORTED_CONTENT",
      "That looks like a channel, playlist or search page. Paste the link to a single video.",
    );
  }
  if (!YT_ID_RE.test(id)) {
    throw new AppError("INVALID_URL", "That YouTube video id isn't valid.");
  }
  return {
    platform: "youtube",
    id,
    kind: "video",
    url: `https://www.youtube.com/watch?v=${id}`,
  };
}

function parseInstagram(seg: string[]): ParsedMediaUrl {
  const idx = seg.findIndex((s) => ["p", "reel", "reels", "tv"].includes(s));
  const code = idx >= 0 ? seg[idx + 1] : undefined;
  if (!code) {
    throw new AppError(
      "UNSUPPORTED_CONTENT",
      "Paste the link to a single public post or reel. Profiles and stories aren't supported.",
    );
  }
  if (!IG_CODE_RE.test(code)) {
    throw new AppError("INVALID_URL", "That Instagram link isn't valid.");
  }
  const type = seg[idx] === "reels" ? "reel" : seg[idx];
  return {
    platform: "instagram",
    id: code,
    kind: type === "reel" || type === "tv" ? "reel" : "post",
    url: `https://www.instagram.com/${type}/${code}/`,
  };
}

function parseFacebook(url: URL, host: string, seg: string[]): ParsedMediaUrl {
  if (host === "fb.watch") {
    const code = seg[0];
    if (!code || !/^[A-Za-z0-9_-]{4,30}$/.test(code)) {
      throw new AppError("INVALID_URL", "That Facebook link isn't valid.");
    }
    return { platform: "facebook", id: code, kind: "video", url: `https://fb.watch/${code}/` };
  }

  const path = url.pathname;
  const isVideo =
    seg.includes("videos") ||
    seg[0] === "watch" ||
    seg[0] === "reel" ||
    (seg[0] === "share" && (seg[1] === "v" || seg[1] === "r"));
  const isPost =
    seg.includes("posts") ||
    seg[0] === "permalink.php" ||
    seg[0] === "photo" ||
    seg[0] === "photo.php" ||
    (seg[0] === "share" && seg[1] === "p");

  if (!isVideo && !isPost) {
    throw new AppError(
      "UNSUPPORTED_CONTENT",
      "Paste the link to a single public Facebook video, reel or post.",
    );
  }

  // Keep only the query parameters that identify content; drop trackers.
  const keep = new URL(`https://www.facebook.com${path}`);
  for (const key of ["v", "id", "story_fbid", "fbid", "set"]) {
    const val = url.searchParams.get(key);
    if (val && /^[A-Za-z0-9_.:-]{1,64}$/.test(val)) keep.searchParams.set(key, val);
  }
  return {
    platform: "facebook",
    kind: isVideo ? "video" : "post",
    url: keep.toString(),
  };
}

function parsePinterest(host: string, seg: string[]): ParsedMediaUrl {
  if (host === "pin.it") {
    const code = seg[0];
    if (!code || !PIN_SHORT_RE.test(code)) {
      throw new AppError("INVALID_URL", "That Pinterest short link isn't valid.");
    }
    return {
      platform: "pinterest",
      kind: "pin",
      url: `https://pin.it/${code}`,
      needsResolve: true,
    };
  }
  const match = PIN_PATH_RE.exec(`/${seg.join("/")}`);
  if (!match) {
    throw new AppError(
      "UNSUPPORTED_CONTENT",
      "Paste the link to a single pin (it looks like pinterest.com/pin/123…). Boards and profiles aren't supported.",
    );
  }
  return {
    platform: "pinterest",
    id: match[1],
    kind: "pin",
    url: `https://www.pinterest.com/pin/${match[1]}/`,
  };
}

/** Extract a pin id from an already-resolved Pinterest URL. */
export function pinIdFromUrl(url: URL): string | null {
  const m = PIN_PATH_RE.exec(url.pathname);
  return m ? m[1] : null;
}
