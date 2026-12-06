import { safeHttpsUrl, sanitizeText } from "../security/request";
import type { ParsedMediaUrl } from "../security/url";
import type { RawMedia } from "../types";
import { metaOEmbed } from "./meta";

/**
 * Facebook: metadata through Meta's official oEmbed API (video or post endpoint).
 * Facebook provides no authorized API for downloading other people's content, so
 * formats are always empty.
 */
export async function analyzeFacebook(parsed: ParsedMediaUrl): Promise<RawMedia> {
  const endpoint = parsed.kind === "video" ? "oembed_video" : "oembed_post";
  const data = await metaOEmbed(endpoint, parsed.url);
  const creator = data.author_name ? sanitizeText(data.author_name, 100) : undefined;
  const label = parsed.kind === "video" ? "video" : "post";
  const title = data.title
    ? sanitizeText(data.title, 200)
    : creator
      ? `Facebook ${label} by ${creator}`
      : `Facebook ${label}`;

  return {
    platform: "facebook",
    sourceUrl: parsed.url,
    title,
    titleDerived: !data.title,
    creator,
    thumbnailUrl: safeHttpsUrl(data.thumbnail_url),
    downloadStatus: "link_only",
    downloadNote:
      "Facebook doesn't offer an authorized way to download other people's videos or posts, so MediaVault links to the original instead. If it's your own content, use “Download your information” in Facebook's Accounts Center.",
    formats: [],
  };
}
