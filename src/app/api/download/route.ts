import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { recordHistory } from "@/lib/history";
import { logEvent } from "@/lib/logger";
import { isAllowedMediaHost } from "@/lib/platforms";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limit";
import { errorResponse, sanitizeFileName } from "@/lib/security/request";
import { safeFetch } from "@/lib/security/ssrf";
import { verifyDownloadToken } from "@/lib/security/token";
import { getCurrentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MEDIA_TYPE = /^(image|video|audio)\/[a-z0-9.+-]+$/;

export async function GET(req: Request) {
  const started = Date.now();
  try {
    const params = new URL(req.url).searchParams;

    // The user must explicitly confirm they have the right to download the file.
    if (params.get("ack") !== "1") {
      throw new AppError("BAD_REQUEST", "Confirm that you own this media or have permission to download it first.");
    }

    const limit = await rateLimit(rateLimitKey("download", req), serverEnv.rateLimitDownloadPerHour, 3600);
    if (!limit.ok) {
      throw new AppError("RATE_LIMITED", "Download limit reached. Please try again later.", {
        retryAfter: limit.retryAfter,
      });
    }

    const claims = verifyDownloadToken(params.get("t") ?? "");
    const target = new URL(claims.u);

    const { res } = await safeFetch(target, {
      method: "GET",
      isAllowedHost: isAllowedMediaHost,
      maxRedirects: 2,
      timeoutMs: 15_000,
    });

    if (res.statusCode !== 200) {
      res.resume();
      throw new AppError("UPSTREAM", "The platform no longer serves this file. Analyze the link again.");
    }
    const type = String(res.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    if (!MEDIA_TYPE.test(type)) {
      res.destroy();
      throw new AppError("UPSTREAM", "The source returned something that isn't a media file.");
    }
    const max = serverEnv.maxDownloadBytes;
    const length = Number(res.headers["content-length"]);
    if (Number.isFinite(length) && length > max) {
      res.destroy();
      throw new AppError("TOO_LARGE", "That file is larger than this server allows.");
    }

    // Record in the signed-in user's history (best effort).
    const { supabase, user } = await getCurrentUser();
    if (supabase && user) {
      await recordHistory(supabase, user.id, {
        platform: claims.pl,
        action: "downloaded",
        source_url: claims.src,
        title: claims.ti,
        creator: claims.cr ?? null,
        duration_seconds: claims.du ?? null,
        thumbnail_url: claims.th ?? null,
        format_label: claims.lb,
      });
    }

    let total = 0;
    const counter = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        total += chunk.byteLength;
        if (total > max) controller.error(new Error("size_limit"));
        else controller.enqueue(chunk);
      },
    });
    const body = (Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>).pipeThrough(counter);

    const fileName = sanitizeFileName(claims.fn);
    const headers = new Headers({
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${fileName.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    if (Number.isFinite(length)) headers.set("Content-Length", String(length));

    logEvent("download", {
      platform: claims.pl,
      outcome: "ok",
      formatKind: type.split("/")[0],
      durationMs: Date.now() - started,
    });
    return new NextResponse(body, { status: 200, headers });
  } catch (err) {
    logEvent("download", {
      outcome: "error",
      code: err instanceof AppError ? err.code : "INTERNAL",
      durationMs: Date.now() - started,
    });
    return errorResponse("download_failed", err);
  }
}
