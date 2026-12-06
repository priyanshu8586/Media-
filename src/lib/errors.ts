export type ErrorCode =
  | "BAD_REQUEST"
  | "INVALID_URL"
  | "UNSUPPORTED_PLATFORM"
  | "UNSUPPORTED_CONTENT"
  | "NOT_CONFIGURED"
  | "NOT_FOUND"
  | "RESTRICTED"
  | "RATE_LIMITED"
  | "UPSTREAM"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "TOO_LARGE"
  | "INTERNAL";

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  INVALID_URL: 400,
  UNSUPPORTED_PLATFORM: 422,
  UNSUPPORTED_CONTENT: 422,
  NOT_CONFIGURED: 503,
  NOT_FOUND: 404,
  RESTRICTED: 403,
  RATE_LIMITED: 429,
  UPSTREAM: 502,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  TOO_LARGE: 413,
  INTERNAL: 500,
};

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly retryAfter?: number;

  constructor(code: ErrorCode, message: string, opts?: { retryAfter?: number }) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS[code];
    this.retryAfter = opts?.retryAfter;
  }
}

export function toErrorBody(err: unknown): {
  status: number;
  body: { ok: false; error: { code: ErrorCode; message: string } };
  retryAfter?: number;
} {
  if (err instanceof AppError) {
    return {
      status: err.status,
      retryAfter: err.retryAfter,
      body: { ok: false, error: { code: err.code, message: err.message } },
    };
  }
  // Never leak internals to the client.
  return {
    status: 500,
    body: {
      ok: false,
      error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." },
    },
  };
}
