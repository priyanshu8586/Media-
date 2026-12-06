import { safeHttpsUrl, sanitizeText } from "../security/request";
import type { ParsedMediaUrl } from "../security/url";
import type { RawMedia } from "../types";
import { metaOEmbed } from "./meta";

/**
 * Instagram: metadata through Meta's official oEmbed API. Instagram provides no
 * authorized API for downloading someone else's posts, so formats are always empty.
 */
export async function analyzeInstagram(parsed: ParsedMediaUrl): Promise<RawMedia> {
  const data = await metaOEmbed("instagram_oembed", parsed.url);
  const creator = data.author_name ? sanitizeText(data.author_name, 100) : undefined;
  const label = parsed.kind === "reel" ? "reel" : "post";
  const title = data.title
    ? sanitizeText(data.title, 200)
    : creator
      ? `Instagram ${label} by ${creator}`
      : `Instagram ${label}`;

  return {
    platform: "instagram",
    sourceUrl: parsed.url,
    title,
    titleDerived: !data.title,
    creator,
    thumbnailUrl: safeHttpsUrl(data.thumbnail_url),
    downloadStatus: "link_only",
    downloadNote:
      "Instagram doesn't offer an authorized way to download other people's posts, so MediaVault links to the original instead. If it's your own content, use Instagram's “Download your information” tool in Accounts Center.",
    formats: [],
  };
}
