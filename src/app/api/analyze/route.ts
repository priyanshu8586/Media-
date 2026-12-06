import { z } from "zod";
import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { recordHistory } from "@/lib/history";
import { logEvent } from "@/lib/logger";
import { analyzeMedia } from "@/lib/platforms";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limit";
import { assertSameOrigin, errorResponse, okResponse, readJson, sanitizeFileName } from "@/lib/security/request";
import { signDownloadToken } from "@/lib/security/token";
import { parseMediaUrl } from "@/lib/security/url";
import { getCurrentUser } from "@/lib/supabase/server";
import type { MediaResult } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  url: z.string({ required_error: "Paste a link to continue." }).max(2048, "That link is too long."),
});

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "audio/mpeg": "mp3",
};

export async function POST(req: Request) {
  const started = Date.now();
  let platform: string | undefined;
  try {
    assertSameOrigin(req);

    const limit = await rateLimit(rateLimitKey("analyze", req), serverEnv.rateLimitAnalyzePerMin, 60);
    if (!limit.ok) {
      throw new AppError("RATE_LIMITED", "You're going a little fast. Wait a moment and try again.", {
        retryAfter: limit.retryAfter,
      });
    }

    const { url } = await readJson(req, bodySchema);
    const parsed = parseMediaUrl(url);
    platform = parsed.platform;
    const raw = await analyzeMedia(parsed);

    const formats = raw.formats.map((f) => {
      const base = sanitizeFileName(`${raw.title} ${f.label}`);
      const token = signDownloadToken({
        u: f.url,
        fn: `${base}.${EXT[f.mimeType] ?? "bin"}`,
        mt: f.mimeType,
        pl: raw.platform,
        ti: raw.title,
        cr: raw.creator,
        th: raw.thumbnailUrl,
        du: raw.durationSeconds,
        src: raw.sourceUrl,
        lb: f.label,
      });
      return {
        id: f.id,
        label: f.label,
        kind: f.kind,
        mimeType: f.mimeType,
        width: f.width,
        height: f.height,
        downloadUrl: `/api/download?t=${encodeURIComponent(token)}`,
      };
    });

    const media: MediaResult = { ...raw, formats };

    const { supabase, user } = await getCurrentUser();
    if (supabase && user) {
      await recordHistory(supabase, user.id, {
        platform: media.platform,
        action: "analyzed",
        source_url: media.sourceUrl,
        title: media.title,
        creator: media.creator ?? null,
        duration_seconds: media.durationSeconds ?? null,
        thumbnail_url: media.thumbnailUrl ?? null,
        format_label: null,
      });
    }

    logEvent("analyze", { platform, outcome: "ok", durationMs: Date.now() - started });
    return okResponse({ media });
  } catch (err) {
    logEvent("analyze", {
      platform,
      outcome: "error",
      code: err instanceof AppError ? err.code : "INTERNAL",
      durationMs: Date.now() - started,
    });
    return errorResponse("analyze_failed", err);
  }
}
