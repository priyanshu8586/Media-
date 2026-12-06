import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { parseMediaUrl } from "@/lib/security/url";

const fails = (input: unknown, code?: string) => {
  try {
    parseMediaUrl(input);
  } catch (e) {
    expect(e).toBeInstanceOf(AppError);
    if (code) expect((e as AppError).code).toBe(code);
    return;
  }
  throw new Error(`expected "${String(input)}" to be rejected`);
};

describe("parseMediaUrl: supported links", () => {
  it("parses YouTube watch, short, shorts and embed links", () => {
    for (const u of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ?si=abc",
      "https://m.youtube.com/shorts/dQw4w9WgXcQ",
      "youtube.com/embed/dQw4w9WgXcQ",
    ]) {
      const p = parseMediaUrl(u);
      expect(p.platform).toBe("youtube");
      expect(p.id).toBe("dQw4w9WgXcQ");
      expect(p.url).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    }
  });

  it("parses Instagram posts and reels and canonicalises them", () => {
    const post = parseMediaUrl("https://www.instagram.com/p/Cx1aB2cD3eF/?igsh=tracking");
    expect(post).toMatchObject({ platform: "instagram", id: "Cx1aB2cD3eF", url: "https://www.instagram.com/p/Cx1aB2cD3eF/" });
    const reel = parseMediaUrl("https://instagram.com/someone/reel/Cx1aB2cD3eF/");
    expect(reel.kind).toBe("reel");
    expect(reel.url).toBe("https://www.instagram.com/reel/Cx1aB2cD3eF/");
  });

  it("parses Facebook videos and strips tracking parameters", () => {
    const p = parseMediaUrl("https://www.facebook.com/watch/?v=1234567890&fbclid=xyz&mibextid=abc");
    expect(p.platform).toBe("facebook");
    expect(p.kind).toBe("video");
    expect(p.url).toBe("https://www.facebook.com/watch/?v=1234567890");
    expect(parseMediaUrl("https://fb.watch/abCd12/").url).toBe("https://fb.watch/abCd12/");
  });

  it("parses Pinterest pins and short links", () => {
    expect(parseMediaUrl("https://www.pinterest.com/pin/123456789012/").id).toBe("123456789012");
    expect(parseMediaUrl("https://in.pinterest.com/pin/some-slug--123456789012/").id).toBe("123456789012");
    const short = parseMediaUrl("https://pin.it/4AbCdEf");
    expect(short.needsResolve).toBe(true);
  });
});

describe("parseMediaUrl: rejected input", () => {
  it("rejects empty, non-string and oversized input", () => {
    fails("", "INVALID_URL");
    fails("   ", "INVALID_URL");
    fails(undefined, "INVALID_URL");
    fails(42, "INVALID_URL");
    fails(`https://youtube.com/watch?v=${"a".repeat(3000)}`, "INVALID_URL");
  });

  it("rejects non-https schemes and dangerous protocols", () => {
    fails("http://www.youtube.com/watch?v=dQw4w9WgXcQ", "INVALID_URL");
    fails("javascript://www.youtube.com/%0Aalert(1)", "INVALID_URL");
    fails("file:///etc/passwd", "INVALID_URL");
    fails("ftp://youtube.com/x", "INVALID_URL");
  });

  it("rejects SSRF-style targets", () => {
    for (const u of [
      "https://127.0.0.1/",
      "https://169.254.169.254/latest/meta-data/",
      "https://[::1]/",
      "https://localhost/",
      "https://0x7f000001/",
      "https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com:8443/watch?v=dQw4w9WgXcQ",
    ]) fails(u);
  });

  it("rejects look-alike hosts", () => {
    fails("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "UNSUPPORTED_PLATFORM");
    fails("https://evil-instagram.com/p/Cx1aB2cD3eF/", "UNSUPPORTED_PLATFORM");
    fails("https://pinterest.com.evil.example/pin/123456789012/", "UNSUPPORTED_PLATFORM");
    fails("https://www.example.com/", "UNSUPPORTED_PLATFORM");
  });

  it("rejects links with whitespace or control characters", () => {
    fails("https://youtu.be/dQw4w9WgXcQ extra", "INVALID_URL");
    fails("https://youtu.be/dQw4\nw9WgXcQ", "INVALID_URL");
    // Surrounding whitespace is trimmed, so a trailing newline from a paste is fine.
    expect(parseMediaUrl("https://youtu.be/dQw4w9WgXcQ\n").id).toBe("dQw4w9WgXcQ");
  });

  it("explains unsupported content types", () => {
    fails("https://www.youtube.com/@somechannel", "UNSUPPORTED_CONTENT");
    fails("https://www.youtube.com/playlist?list=PL123", "UNSUPPORTED_CONTENT");
    fails("https://www.instagram.com/someone/", "UNSUPPORTED_CONTENT");
    fails("https://www.instagram.com/stories/someone/123/", "UNSUPPORTED_CONTENT");
    fails("https://www.facebook.com/login", "UNSUPPORTED_CONTENT");
    fails("https://www.pinterest.com/someone/board-name/", "UNSUPPORTED_CONTENT");
  });

  it("rejects malformed ids", () => {
    fails("https://www.youtube.com/watch?v=short", "INVALID_URL");
    fails("https://www.youtube.com/watch?v=dQw4w9WgXcQ%27%3B", "INVALID_URL");
  });
});
