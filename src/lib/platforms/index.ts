import { AppError } from "../errors";
import type { ParsedMediaUrl } from "../security/url";
import type { PlatformId, RawMedia } from "../types";
import { analyzeFacebook } from "./facebook";
import { analyzeInstagram } from "./instagram";
import { metaConfigured } from "./meta";
import { analyzePinterest, isPinterestCdnHost, pinterestConfigured } from "./pinterest";
import { analyzeYouTube, youtubeConfigured } from "./youtube";

export async function analyzeMedia(parsed: ParsedMediaUrl): Promise<RawMedia> {
  switch (parsed.platform) {
    case "youtube":
      return analyzeYouTube(parsed);
    case "instagram":
      return analyzeInstagram(parsed);
    case "facebook":
      return analyzeFacebook(parsed);
    case "pinterest":
      return analyzePinterest(parsed);
    default:
      throw new AppError("UNSUPPORTED_PLATFORM", "That platform isn't supported.");
  }
}

/** CDN hosts the download proxy may contact. Only platforms with an authorized download path appear here. */
export function isAllowedMediaHost(host: string): boolean {
  return isPinterestCdnHost(host.toLowerCase());
}

export interface PlatformStatus {
  id: PlatformId;
  label: string;
  source: string;
  configured: boolean;
  download: string;
}

/** Capability table for the home page. Reports booleans only, never key values. */
export function platformStatus(): PlatformStatus[] {
  return [
    {
      id: "youtube",
      label: "YouTube",
      source: "YouTube Data API v3",
      configured: youtubeConfigured(),
      download: "Link to original",
    },
    {
      id: "instagram",
      label: "Instagram",
      source: "Meta oEmbed",
      configured: metaConfigured(),
      download: "Link to original",
    },
    {
      id: "facebook",
      label: "Facebook",
      source: "Meta oEmbed",
      configured: metaConfigured(),
      download: "Link to original",
    },
    {
      id: "pinterest",
      label: "Pinterest",
      source: "Pinterest API v5",
      configured: pinterestConfigured(),
      download: "Images via official API",
    },
  ];
}
