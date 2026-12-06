import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { parseIsoDuration } from "@/lib/platforms/youtube";
import { isAllowedMediaHost } from "@/lib/platforms";
import { sanitizeFileName, sanitizeText, safeHttpsUrl } from "@/lib/security/request";
import { isPrivateAddress, safeFetch } from "@/lib/security/ssrf";
import { signDownloadToken, verifyDownloadToken } from "@/lib/security/token";

describe("isPrivateAddress", () => {
  it("blocks loopback, private, link-local and metadata addresses", () => {
    for (const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "172.16.0.1",
      "172.31.255.255",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "::1",
      "::",
      "fe80::1",
      "fd12:3456::1",
      "::ffff:127.0.0.1",
      "::ffff:7f00:1",
      "not-an-ip",
    ]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
  });

  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"]) {
      expect(isPrivateAddress(ip), ip).toBe(false);
    }
  });
});

describe("safeFetch", () => {
  it("refuses hosts that are not on the allow-list before any network call", async () => {
    await expect(
      safeFetch(new URL("https://169.254.169.254/latest"), { isAllowedHost: () => true }),
    ).rejects.toMatchObject({ code: "RESTRICTED" });
    await expect(
      safeFetch(new URL("https://evil.example/x.jpg"), { isAllowedHost: isAllowedMediaHost }),
    ).rejects.toMatchObject({ code: "RESTRICTED" });
    await expect(
      safeFetch(new URL("http://i.pinimg.com/x.jpg"), { isAllowedHost: isAllowedMediaHost }),
    ).rejects.toMatchObject({ code: "RESTRICTED" });
  });
});

describe("isAllowedMediaHost", () => {
  it("accepts only the Pinterest CDN and its subdomains", () => {
    expect(isAllowedMediaHost("i.pinimg.com")).toBe(true);
    expect(isAllowedMediaHost("pinimg.com")).toBe(true);
    expect(isAllowedMediaHost("pinimg.com.evil.example")).toBe(false);
    expect(isAllowedMediaHost("evilpinimg.com")).toBe(false);
    expect(isAllowedMediaHost("googlevideo.com")).toBe(false);
  });
});

describe("download tokens", () => {
  const claims = {
    u: "https://i.pinimg.com/originals/aa/bb/cc.jpg",
    fn: "pin.jpg",
    mt: "image/jpeg",
    pl: "pinterest" as const,
    ti: "A pin",
    src: "https://www.pinterest.com/pin/123456789012/",
    lb: "1200 × 800",
  };

  beforeEach(() => {
    process.env.DOWNLOAD_TOKEN_SECRET = "test-secret-with-enough-length-1234";
  });
  afterEach(() => {
    delete process.env.DOWNLOAD_TOKEN_SECRET;
  });

  it("round-trips valid claims", () => {
    const token = signDownloadToken(claims);
    expect(verifyDownloadToken(token)).toMatchObject({ u: claims.u, pl: "pinterest" });
  });

  it("rejects a tampered payload", () => {
    const token = signDownloadToken(claims);
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ ...JSON.parse(Buffer.from(payload, "base64url").toString()), u: "https://evil.example/" }),
    ).toString("base64url");
    expect(() => verifyDownloadToken(`${forged}.${sig}`)).toThrow(AppError);
  });

  it("rejects a token signed with another secret", () => {
    const token = signDownloadToken(claims);
    process.env.DOWNLOAD_TOKEN_SECRET = "a-completely-different-secret-9876";
    expect(() => verifyDownloadToken(token)).toThrow(AppError);
  });

  it("rejects expired tokens, garbage and oversized input", () => {
    const token = signDownloadToken(claims, Date.now() - 60 * 60 * 1000);
    expect(() => verifyDownloadToken(token)).toThrow(AppError);
    expect(() => verifyDownloadToken("nonsense")).toThrow(AppError);
    expect(() => verifyDownloadToken("a".repeat(7000))).toThrow(AppError);
  });

  it("refuses to sign without a configured secret", () => {
    delete process.env.DOWNLOAD_TOKEN_SECRET;
    expect(() => signDownloadToken(claims)).toThrow(/not configured/i);
  });
});

describe("sanitizers", () => {
  it("sanitizeText strips control characters and angle brackets", () => {
    expect(sanitizeText("  <script>alert(1)</script>\u0000 hi\n\nthere ", 100)).toBe("script alert(1) /script hi there");
    expect(sanitizeText("x".repeat(500), 10)).toHaveLength(10);
  });

  it("sanitizeFileName removes path tricks and odd characters", () => {
    expect(sanitizeFileName("../../etc/passwd")).not.toContain("/");
    expect(sanitizeFileName('a"b\r\nc.jpg')).toBe("abc.jpg");
    expect(sanitizeFileName("..")).toBe("mediavault-download");
    expect(sanitizeFileName("")).toBe("mediavault-download");
  });

  it("safeHttpsUrl accepts only https URLs", () => {
    expect(safeHttpsUrl("https://i.ytimg.com/vi/x/hq.jpg")).toBeDefined();
    expect(safeHttpsUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeHttpsUrl("http://example.com/a.jpg")).toBeUndefined();
    expect(safeHttpsUrl(undefined)).toBeUndefined();
  });
});

describe("parseIsoDuration", () => {
  it("converts ISO 8601 durations", () => {
    expect(parseIsoDuration("PT3M33S")).toBe(213);
    expect(parseIsoDuration("PT1H2M3S")).toBe(3723);
    expect(parseIsoDuration("P1DT1S")).toBe(86401);
    expect(parseIsoDuration("PT0S")).toBeUndefined();
    expect(parseIsoDuration("garbage")).toBeUndefined();
    expect(parseIsoDuration(undefined)).toBeUndefined();
  });
});
