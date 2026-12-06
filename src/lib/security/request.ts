import { NextResponse } from "next/server";
import type { ZodTypeAny, z } from "zod";
import { AppError, toErrorBody } from "../errors";
import { logError } from "../logger";

const MAX_BODY_BYTES = 8 * 1024;

/**
 * Same-origin guard for state-changing requests. Browsers always send Origin on
 * cross-site POST/PUT/DELETE; if it is present it must match this host.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("FORBIDDEN", "Cross-site requests are not allowed.");
  }
  if (originHost !== host) throw new AppError("FORBIDDEN", "Cross-site requests are not allowed.");
}

export async function readJson<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S>> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new AppError("BAD_REQUEST", "Send the request as JSON.");
  }
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) throw new AppError("TOO_LARGE", "That request is too large.");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError("BAD_REQUEST", "The request body is not valid JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new AppError("BAD_REQUEST", first?.message ?? "The request is not valid.");
  }
  return parsed.data;
}

export function errorResponse(event: string, err: unknown): NextResponse {
  if (!(err instanceof AppError)) logError(event, err);
  const { status, body, retryAfter } = toErrorBody(err);
  const res = NextResponse.json(body, { status });
  if (retryAfter) res.headers.set("Retry-After", String(retryAfter));
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export function okResponse<T extends object>(data: T, init?: ResponseInit): NextResponse {
  const res = NextResponse.json({ ok: true, ...data }, init);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/** Strip control characters and angle brackets; collapse whitespace; cap length. */
export function sanitizeText(input: string, max: number): string {
  return (
    input
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max)
  );
}

/** Safe download file name: letters, digits, dash, underscore, dot, space. */
export function sanitizeFileName(name: string, fallback = "mediavault-download"): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return cleaned && cleaned !== "." && cleaned !== ".." ? cleaned : fallback;
}

/** Only http(s) URLs may be rendered as links or images from upstream data. */
export function safeHttpsUrl(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  try {
    const u = new URL(input);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}
