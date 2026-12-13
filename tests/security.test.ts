// @vitest-environment node
import fs from "node:fs/promises";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withTempProcessingDir } from "@/lib/media/temp-storage";
import { InMemoryRateLimiter } from "@/lib/security/rate-limit";
import {
  assertSafeRemoteUrl,
  createDownloadToken,
  isAllowedMediaHost,
  isPrivateOrReservedIp,
  safeFetchWithRedirects,
  sanitizeFilename,
  verifyDownloadToken,
} from "@/lib/security/url-safety";

describe("Security utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.INSTAFLOW_DOWNLOAD_SECRET;
  });

  it("blocks private, loopback, link-local, CGNAT, and IPv4-mapped IPv6 addresses", () => {
    const blockedIps = [
      "127.0.0.1",
      "10.0.0.5",
      "172.16.0.1",
      "192.168.1.42",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "224.0.0.1",
      "::1",
      "::",
      "fe80::1",
      "fc00::1",
      "fd12:3456::1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "not-an-ip",
    ];
    for (const ip of blockedIps) {
      expect(isPrivateOrReservedIp(ip), `Expected ${ip} to be blocked`).toBe(true);
    }

    const publicIps = ["8.8.8.8", "157.240.22.174", "2606:4700:4700::1111"];
    for (const ip of publicIps) {
      expect(isPrivateOrReservedIp(ip), `Expected ${ip} to be allowed`).toBe(false);
    }
  });

  it("enforces host allowlist and DNS-backed SSRF checks in assertSafeRemoteUrl", async () => {
    const publicDns = async () => [{ address: "157.240.22.174", family: 4 }];
    const privateDns = async () => [{ address: "169.254.169.254", family: 4 }];

    const valid = await assertSafeRemoteUrl(
      "https://scontent.cdninstagram.com/v/t50.2886-16/media.mp4",
      isAllowedMediaHost,
      { dnsLookup: publicDns }
    );
    expect(valid.hostname).toBe("scontent.cdninstagram.com");

    await expect(
      assertSafeRemoteUrl("http://scontent.cdninstagram.com/media.mp4", isAllowedMediaHost, {
        dnsLookup: publicDns,
      })
    ).rejects.toThrow("UNSAFE_URL_PROTOCOL");

    await expect(
      assertSafeRemoteUrl("https://127.0.0.1/media.mp4", isAllowedMediaHost, {
        dnsLookup: publicDns,
      })
    ).rejects.toThrow("UNSAFE_URL_IP_LITERAL");

    await expect(
      assertSafeRemoteUrl("https://evil.example.com/media.mp4", isAllowedMediaHost, {
        dnsLookup: publicDns,
      })
    ).rejects.toThrow("UNSAFE_URL_DISALLOWED_HOST");

    await expect(
      assertSafeRemoteUrl("https://scontent.cdninstagram.com/media.mp4", isAllowedMediaHost, {
        dnsLookup: privateDns,
      })
    ).rejects.toThrow("UNSAFE_URL_PRIVATE_IP");
  });

  it("validates redirect targets and blocks unsafe or looping redirects", async () => {
    const publicDns = async () => [{ address: "157.240.22.174", family: 4 }];

    const unsafeRedirectFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { Location: "https://internal.local/secret" },
      })
    );

    await expect(
      safeFetchWithRedirects(
        "https://scontent.cdninstagram.com/video.mp4",
        { method: "GET" },
        isAllowedMediaHost,
        { dnsLookup: publicDns, fetchImpl: unsafeRedirectFetch }
      )
    ).rejects.toThrow("UNSAFE_URL_DISALLOWED_HOST");

    const safeRedirectFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { Location: "https://video.fbcdn.net/final.mp4" },
        })
      )
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const res = await safeFetchWithRedirects(
      "https://scontent.cdninstagram.com/video.mp4",
      { method: "GET" },
      isAllowedMediaHost,
      { dnsLookup: publicDns, fetchImpl: safeRedirectFetch }
    );
    expect(res.status).toBe(200);
    expect(safeRedirectFetch).toHaveBeenCalledTimes(2);
  });

  it("sanitizes filenames against traversal and header injection", () => {
    expect(
      sanitizeFilename("../../etc/passwd\r\nSet-Cookie: evil=1", "fallback", "video/mp4")
    ).toBe("etc_passwdSet-Cookie_evil_1.mp4");
    expect(sanitizeFilename("...///", "instaflow_reel", "image/jpeg")).toBe(
      "instaflow_reel.jpg"
    );
  });

  it("creates, verifies, and rejects tampered or expired HMAC download tokens", () => {
    process.env.INSTAFLOW_DOWNLOAD_SECRET = "super-secret-signing-key-for-tests";

    const { token } = createDownloadToken(
      {
        mediaUrl: "https://scontent.cdninstagram.com/video.mp4",
        filename: "instaflow_reel.mp4",
        contentType: "video/mp4",
        mediaType: "video",
      },
      120
    );

    const verified = verifyDownloadToken(token);
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.payload.filename).toBe("instaflow_reel.mp4");
    }

    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(verifyDownloadToken(tampered)).toEqual({ ok: false, code: "INVALID_TOKEN" });

    const futureSec = Math.floor(Date.now() / 1000) + 500;
    expect(verifyDownloadToken(token, futureSec)).toEqual({
      ok: false,
      code: "EXPIRED_TOKEN",
    });
  });

  it("enforces rate limits per window cleanly", () => {
    const limiter = new InMemoryRateLimiter();
    const cfg = { windowMs: 1000, maxRequests: 2 };

    expect(limiter.check("1.2.3.4", cfg, 100).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", cfg, 200).allowed).toBe(true);
    const blocked = limiter.check("1.2.3.4", cfg, 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Resets after window passes
    expect(limiter.check("1.2.3.4", cfg, 1200).allowed).toBe(true);
  });

  it("cleans up temporary directories automatically even when processing fails", async () => {
    let createdPath = "";
    await expect(
      withTempProcessingDir("instaflow-test", async (dir) => {
        createdPath = dir;
        await fs.writeFile(`${dir}/temp.bin`, "data");
        throw new Error("boom");
      })
    ).rejects.toThrow("boom");

    await expect(fs.access(createdPath)).rejects.toThrow();
  });
});
