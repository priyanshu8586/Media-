import dns from "node:dns";
import type { IncomingMessage } from "node:http";
import https from "node:https";
import net from "node:net";
import { AppError } from "../errors";

/* ------------------------------------------------------------------ *
 * Address classification
 * ------------------------------------------------------------------ */

function isPrivateV4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b, c] = p;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224 // multicast, reserved, broadcast
  );
}

function isPrivateV6(ip: string): boolean {
  const l = ip.toLowerCase();
  if (l === "::" || l === "::1") return true;
  if (l.startsWith("::ffff:")) {
    const rest = l.slice(7);
    if (rest.includes(".")) return isPrivateV4(rest);
    const g = rest.split(":");
    if (g.length === 2) {
      const hi = parseInt(g[0], 16);
      const lo = parseInt(g[1], 16);
      return isPrivateV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    return true;
  }
  return (
    l.startsWith("fc") ||
    l.startsWith("fd") || // unique local
    /^fe[89ab]/.test(l) || // link-local
    l.startsWith("ff") || // multicast
    l.startsWith("64:ff9b:") || // NAT64
    l.startsWith("2001:db8") // documentation
  );
}

/** True for loopback, private, link-local, metadata, multicast and reserved addresses. */
export function isPrivateAddress(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 4) return isPrivateV4(ip);
  if (v === 6) return isPrivateV6(ip);
  return true; // not an IP at all: treat as unsafe
}

/* ------------------------------------------------------------------ *
 * Guarded outbound requests
 *
 * The DNS lookup used for the TCP connection is the one that is checked,
 * so a hostname cannot resolve to a public address during validation and
 * a private one when connecting (DNS rebinding).
 * ------------------------------------------------------------------ */

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address?: string | dns.LookupAddress[],
  family?: number,
) => void;

function guardedLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: LookupCallback,
): void {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
      return callback(new Error("blocked_address") as NodeJS.ErrnoException);
    }
    if (options?.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

export interface SafeRequestOptions {
  method?: "GET" | "HEAD";
  headers?: Record<string, string>;
  timeoutMs?: number;
}

function safeRequestOnce(url: URL, opts: SafeRequestOptions): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        protocol: "https:",
        hostname: url.hostname,
        port: 443,
        path: `${url.pathname}${url.search}`,
        method: opts.method ?? "GET",
        headers: {
          "user-agent": "MediaVault/1.0",
          accept: "*/*",
          ...opts.headers,
        },
        timeout: opts.timeoutMs ?? 10_000,
        lookup: guardedLookup as unknown as net.LookupFunction,
      },
      resolve,
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

export interface SafeFetchOptions extends SafeRequestOptions {
  /** Return true only for hostnames this call is allowed to contact. */
  isAllowedHost: (hostname: string) => boolean;
  maxRedirects?: number;
}

export interface SafeFetchResult {
  res: IncomingMessage;
  finalUrl: URL;
}

/**
 * Fetch a URL over https, following redirects manually and re-validating
 * every hop: https only, no credentials, host on the allow-list, and a
 * public IP address at connection time.
 */
export async function safeFetch(start: URL, opts: SafeFetchOptions): Promise<SafeFetchResult> {
  const maxRedirects = opts.maxRedirects ?? 3;
  let current = start;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (
      current.protocol !== "https:" ||
      current.username ||
      current.password ||
      (current.port && current.port !== "443") ||
      net.isIP(current.hostname) ||
      !opts.isAllowedHost(current.hostname.toLowerCase())
    ) {
      throw new AppError("RESTRICTED", "That address is not on the list of sources MediaVault may contact.");
    }

    let res: IncomingMessage;
    try {
      res = await safeRequestOnce(current, opts);
    } catch (err) {
      if (err instanceof Error && err.message === "blocked_address") {
        throw new AppError("RESTRICTED", "That address is not on the list of sources MediaVault may contact.");
      }
      throw new AppError("UPSTREAM", "The source did not respond. Please try again later.");
    }

    const status = res.statusCode ?? 0;
    const location = res.headers.location;
    if ([301, 302, 303, 307, 308].includes(status) && location) {
      res.resume(); // discard body
      try {
        current = new URL(location, current);
      } catch {
        throw new AppError("UPSTREAM", "The source returned an invalid redirect.");
      }
      continue;
    }
    return { res, finalUrl: current };
  }
  throw new AppError("UPSTREAM", "The source redirected too many times.");
}
