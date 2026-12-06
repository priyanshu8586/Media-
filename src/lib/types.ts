export type PlatformId = "youtube" | "instagram" | "facebook" | "pinterest";

export const PLATFORM_LABEL: Record<PlatformId, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
  pinterest: "Pinterest",
};

export interface MediaFormat {
  id: string;
  label: string;
  kind: "image" | "video" | "audio";
  mimeType: string;
  width?: number;
  height?: number;
  /** Path on this site that streams the file; carries a short-lived signed token. */
  downloadUrl: string;
}

/**
 * - "available": the platform's official API returned a media file we may fetch.
 * - "link_only": no authorized download method exists; we only link to the original.
 */
export type DownloadStatus = "available" | "link_only";

export interface MediaResult {
  platform: PlatformId;
  sourceUrl: string;
  title: string;
  /** True when the platform gave no title and we composed one from other fields. */
  titleDerived?: boolean;
  creator?: string;
  durationSeconds?: number;
  thumbnailUrl?: string;
  downloadStatus: DownloadStatus;
  /** Plain-language explanation shown next to the download status. */
  downloadNote: string;
  formats: MediaFormat[];
}

/** What a service returns before formats are signed into download URLs. */
export interface RawFormat {
  id: string;
  label: string;
  kind: "image" | "video" | "audio";
  mimeType: string;
  width?: number;
  height?: number;
  /** Direct URL on an allow-listed platform CDN. */
  url: string;
}

export interface RawMedia extends Omit<MediaResult, "formats"> {
  formats: RawFormat[];
}

export interface HistoryRow {
  id: string;
  platform: PlatformId;
  action: "analyzed" | "downloaded";
  source_url: string;
  title: string;
  creator: string | null;
  duration_seconds: number | null;
  thumbnail_url: string | null;
  format_label: string | null;
  created_at: string;
}

export type ThemePreference = "dark" | "light" | "system";
