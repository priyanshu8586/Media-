// Privacy-friendly logging: structured one-line JSON, no IP addresses, no pasted
// URLs, no titles, no user identifiers. Only fields on this allow-list are kept.

const ALLOWED = new Set([
  "platform",
  "outcome",
  "code",
  "status",
  "durationMs",
  "bytes",
  "formatKind",
]);

type Fields = Record<string, string | number | boolean | undefined>;

export function logEvent(event: string, fields: Fields = {}): void {
  const safe: Fields = {};
  for (const [k, v] of Object.entries(fields)) {
    if (ALLOWED.has(k)) safe[k] = v;
  }
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ t: new Date().toISOString(), event, ...safe }));
}

export function logError(event: string, err: unknown): void {
  const name = err instanceof Error ? err.name : "UnknownError";
  // eslint-disable-next-line no-console
  console.error(JSON.stringify({ t: new Date().toISOString(), event, error: name }));
}
