import { describe, expect, it } from "vitest";
import { validateInstagramUrl } from "@/lib/validation/instagram-url";

describe("validateInstagramUrl", () => {
  it("normalizes canonical post, reel, and tv URLs and strips tracking params", () => {
    const reel = validateInstagramUrl(
      "https://www.instagram.com/reel/C8AbCdEf123/?igsh=MzRlODBiNWFlZA=="
    );
    expect(reel.isValid).toBe(true);
    expect(reel.supportedForLookup).toBe(true);
    expect(reel.kind).toBe("reel");
    expect(reel.shortcode).toBe("C8AbCdEf123");
    expect(reel.normalizedUrl).toBe("https://www.instagram.com/reel/C8AbCdEf123/");

    const post = validateInstagramUrl("http://instagram.com/p/Post_999-abc/?utm_source=ig");
    expect(post.isValid).toBe(true);
    expect(post.supportedForLookup).toBe(true);
    expect(post.kind).toBe("post");
    expect(post.normalizedUrl).toBe("https://www.instagram.com/p/Post_999-abc/");

    const tv = validateInstagramUrl("https://m.instagram.com/tv/TvCode12345");
    expect(tv.isValid).toBe(true);
    expect(tv.kind).toBe("tv");
    expect(tv.normalizedUrl).toBe("https://www.instagram.com/tv/TvCode12345/");
  });

  it("supports scheme-less Instagram links and user-scoped media links", () => {
    const schemeless = validateInstagramUrl("instagr.am/p/ShortCode12");
    expect(schemeless.isValid).toBe(true);
    expect(schemeless.supportedForLookup).toBe(true);
    expect(schemeless.normalizedUrl).toBe("https://www.instagram.com/p/ShortCode12/");

    const userScoped = validateInstagramUrl(
      "https://www.instagram.com/creators/reel/ReelCode777/"
    );
    expect(userScoped.isValid).toBe(true);
    expect(userScoped.supportedForLookup).toBe(true);
    expect(userScoped.username).toBe("creators");
    expect(userScoped.shortcode).toBe("ReelCode777");
  });

  it("identifies Stories, profile links, and /share/ links as unsupported for direct lookup", () => {
    const story = validateInstagramUrl("https://www.instagram.com/stories/natgeo/123456/");
    expect(story.isValid).toBe(true);
    expect(story.supportedForLookup).toBe(false);
    expect(story.kind).toBe("stories");
    expect(story.code).toBe("UNSUPPORTED_CONTENT_TYPE");

    const profile = validateInstagramUrl("https://www.instagram.com/natgeo/");
    expect(profile.isValid).toBe(true);
    expect(profile.supportedForLookup).toBe(false);
    expect(profile.kind).toBe("profile");
    expect(profile.code).toBe("PROFILE_URL_NOT_MEDIA");

    const share = validateInstagramUrl("https://www.instagram.com/share/BA123456/");
    expect(share.isValid).toBe(true);
    expect(share.supportedForLookup).toBe(false);
    expect(share.code).toBe("UNSUPPORTED_CONTENT_TYPE");
  });

  it("rejects non-Instagram domains, malformed URLs, credentials, ports, and unsafe schemes", () => {
    expect(validateInstagramUrl("").code).toBe("EMPTY_URL");
    expect(validateInstagramUrl("   ").code).toBe("EMPTY_URL");
    expect(validateInstagramUrl("https://youtube.com/watch?v=123").code).toBe(
      "UNSUPPORTED_DOMAIN"
    );
    expect(validateInstagramUrl("https://instagram.com.evil.example/reel/abc12345").code).toBe(
      "UNSUPPORTED_DOMAIN"
    );
    expect(validateInstagramUrl("https://l.instagram.com/?u=https://evil.com").code).toBe(
      "UNSUPPORTED_DOMAIN"
    );
    expect(validateInstagramUrl("javascript:alert(1)").code).toBe("INVALID_PROTOCOL");
    expect(validateInstagramUrl("https://user:pass@instagram.com/reel/abc12345").code).toBe(
      "INVALID_CREDENTIALS"
    );
    expect(validateInstagramUrl("https://instagram.com:8443/reel/abc12345").code).toBe(
      "UNSUPPORTED_PORT"
    );
    expect(validateInstagramUrl("https://instagram.com/p/a").code).toBe("MALFORMED_URL");
    expect(validateInstagramUrl("https://instagram.com/reel/abc\n123").code).toBe(
      "MALFORMED_URL"
    );
    expect(validateInstagramUrl(`https://instagram.com/p/${"a".repeat(2100)}`).code).toBe(
      "URL_TOO_LONG"
    );
  });
});
