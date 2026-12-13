// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as downloadGet } from "@/app/api/download/route";
import { POST as resolvePost } from "@/app/api/resolve/route";
import {
  downloadRateLimiter,
  resolveRateLimiter,
} from "@/lib/security/rate-limit";
import { createDownloadToken } from "@/lib/security/url-safety";

function makeResolveRequest(body: string, ip = "203.0.113.10"): NextRequest {
  return new NextRequest("http://localhost:3000/api/resolve", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body,
  });
}

describe("API Route Handlers", () => {
  beforeEach(() => {
    resolveRateLimiter.reset();
    downloadRateLimiter.reset();
    delete process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN;
    delete process.env.META_OEMBED_ACCESS_TOKEN;
    delete process.env.INSTAFLOW_AUTHORIZED_PROVIDER_URL;
  });

  it("POST /api/resolve rejects invalid domains, malformed JSON, and oversized bodies", async () => {
    const invalidDomainRes = await resolvePost(
      makeResolveRequest(JSON.stringify({ url: "https://youtube.com/watch?v=dQw4w9WgXcQ" }))
    );
    expect(invalidDomainRes.status).toBe(400);
    const invalidJson = await invalidDomainRes.json();
    expect(invalidJson.ok).toBe(false);
    expect(invalidJson.error.code).toBe("UNSUPPORTED_DOMAIN");

    const badJsonRes = await resolvePost(makeResolveRequest("{not-json"));
    expect(badJsonRes.status).toBe(400);

    const hugeBody = JSON.stringify({ url: `https://instagram.com/p/${"a".repeat(9000)}` });
    const hugeRes = await resolvePost(makeResolveRequest(hugeBody));
    expect(hugeRes.status).toBe(413);
  });

  it("POST /api/resolve returns honest unsupported status for valid links when no provider is configured", async () => {
    const res = await resolvePost(
      makeResolveRequest(JSON.stringify({ url: "https://www.instagram.com/reel/C8Test12345/" }))
    );
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload.ok).toBe(true);
    expect(payload.data.availability).toBe("unsupported");
    expect(payload.data.options).toEqual([]);
  });

  it("POST /api/resolve enforces rate limiting", async () => {
    process.env.INSTAFLOW_RESOLVE_RATE_LIMIT = "2";

    const first = await resolvePost(
      makeResolveRequest(JSON.stringify({ url: "https://www.instagram.com/reel/C8Test12345/" }), "198.51.100.7")
    );
    const second = await resolvePost(
      makeResolveRequest(JSON.stringify({ url: "https://www.instagram.com/reel/C8Test12345/" }), "198.51.100.7")
    );
    const third = await resolvePost(
      makeResolveRequest(JSON.stringify({ url: "https://www.instagram.com/reel/C8Test12345/" }), "198.51.100.7")
    );

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(third.headers.get("Retry-After")).toBeTruthy();

    delete process.env.INSTAFLOW_RESOLVE_RATE_LIMIT;
  });

  it("GET /api/download rejects arbitrary url params, missing tokens, invalid tokens, and expired tokens", async () => {
    const openProxyAttempt = await downloadGet(
      new NextRequest("http://localhost:3000/api/download?url=https://evil.com/file.mp4")
    );
    expect(openProxyAttempt.status).toBe(400);

    const missingToken = await downloadGet(
      new NextRequest("http://localhost:3000/api/download")
    );
    expect(missingToken.status).toBe(400);

    const invalidToken = await downloadGet(
      new NextRequest("http://localhost:3000/api/download?token=bad.token")
    );
    expect(invalidToken.status).toBe(403);

    process.env.INSTAFLOW_DOWNLOAD_SECRET = "api-route-test-secret-key";
    const { token: expiredToken } = createDownloadToken(
      {
        mediaUrl: "https://scontent.cdninstagram.com/video.mp4",
        filename: "expired.mp4",
        contentType: "video/mp4",
        mediaType: "video",
      },
      -10
    );

    const expiredRes = await downloadGet(
      new NextRequest(`http://localhost:3000/api/download?token=${encodeURIComponent(expiredToken)}`)
    );
    expect(expiredRes.status).toBe(410);

    delete process.env.INSTAFLOW_DOWNLOAD_SECRET;
  });
});
