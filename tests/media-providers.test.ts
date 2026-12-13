// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AuthorizedPartnerProvider,
  InstagramGraphApiProvider,
  MetaOEmbedProvider,
} from "@/lib/media/instagram-provider";
import { resolveMediaThroughProviders } from "@/lib/media/media-provider";
import { DownloadError, streamAuthorizedMediaDownload } from "@/lib/media/stream-download";
import { createDownloadToken } from "@/lib/security/url-safety";

const SAMPLE_TARGET = {
  normalizedUrl: "https://www.instagram.com/reel/C8Sample123/",
  shortcode: "C8Sample123",
  kind: "reel" as const,
  username: null,
};

const PUBLIC_DNS = async () => [{ address: "157.240.22.174", family: 4 }];

describe("Media providers and download pipeline", () => {
  afterEach(() => {
    delete process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN;
    delete process.env.INSTAGRAM_GRAPH_USER_ID;
    delete process.env.META_OEMBED_ACCESS_TOKEN;
    delete process.env.INSTAFLOW_AUTHORIZED_PROVIDER_URL;
    delete process.env.INSTAFLOW_AUTHORIZED_PROVIDER_TOKEN;
    delete process.env.INSTAFLOW_DOWNLOAD_SECRET;
  });

  it("returns an honest unsupported response when no authorized provider is configured", async () => {
    const result = await resolveMediaThroughProviders(SAMPLE_TARGET, [
      new InstagramGraphApiProvider({ dnsLookup: PUBLIC_DNS }),
      new AuthorizedPartnerProvider({ dnsLookup: PUBLIC_DNS }),
      new MetaOEmbedProvider({ dnsLookup: PUBLIC_DNS }),
    ]);

    expect(result.availability).toBe("unsupported");
    expect(result.reasonCode).toBe("NO_AUTHORIZED_PROVIDER_CONFIGURED");
    expect(result.options).toEqual([]);
  });

  it("resolves owned Instagram Graph API media into signed download options", async () => {
    process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN = "ig-test-token-value";
    process.env.INSTAFLOW_DOWNLOAD_SECRET = "test-download-secret-123456";

    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [
            {
              id: "178900112233",
              media_type: "VIDEO",
              media_product_type: "REELS",
              media_url: "https://video.cdninstagram.com/v/t50/reel.mp4",
              thumbnail_url: "https://scontent.cdninstagram.com/v/t51/thumb.jpg",
              permalink: "https://www.instagram.com/reel/C8Sample123/",
              caption: "Sunset ocean clip",
              username: "instaflow_official",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const provider = new InstagramGraphApiProvider({ dnsLookup: PUBLIC_DNS });
    const result = await resolveMediaThroughProviders(SAMPLE_TARGET, [provider], {
      context: { fetchImpl: mockFetch },
      urlSafetyOptions: { dnsLookup: PUBLIC_DNS },
    });

    expect(result.availability).toBe("available");
    expect(result.mediaType).toBe("reel");
    expect(result.authorUsername).toBe("instaflow_official");
    expect(result.options).toHaveLength(1);
    expect(result.options[0]?.downloadToken).toBeTruthy();
    expect(result.options[0]?.resolution).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("ig-test-token-value");
    expect(JSON.stringify(result)).not.toContain("test-download-secret-123456");
  });

  it("honestly reports Meta media_url omission when copyrighted audio or download restriction applies", async () => {
    process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN = "ig-test-token-value";

    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [
            {
              id: "178900112244",
              media_type: "VIDEO",
              media_product_type: "REELS",
              permalink: "https://www.instagram.com/reel/C8Sample123/",
              caption: "Licensed audio reel",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const provider = new InstagramGraphApiProvider({ dnsLookup: PUBLIC_DNS });
    const result = await resolveMediaThroughProviders(SAMPLE_TARGET, [provider], {
      context: { fetchImpl: mockFetch },
      urlSafetyOptions: { dnsLookup: PUBLIC_DNS },
    });

    expect(result.availability).toBe("unsupported");
    expect(result.reasonCode).toBe("META_MEDIA_URL_OMITTED");
    expect(result.options).toEqual([]);
  });

  it("treats Meta oEmbed Read strictly as embed-only without fabricating downloads", async () => {
    process.env.META_OEMBED_ACCESS_TOKEN = "oembed-test-token";

    const mockFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: "rich",
          version: "1.0",
          provider_name: "Instagram",
          width: 540,
          html: "<blockquote>embed</blockquote>",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const provider = new MetaOEmbedProvider({ dnsLookup: PUBLIC_DNS });
    const result = await resolveMediaThroughProviders(SAMPLE_TARGET, [provider], {
      context: { fetchImpl: mockFetch },
      urlSafetyOptions: { dnsLookup: PUBLIC_DNS },
    });

    expect(result.availability).toBe("unsupported");
    expect(result.reasonCode).toBe("OEMBED_EMBED_ONLY");
    expect(result.embedInfo?.providerName).toBe("Instagram");
    expect(result.options).toEqual([]);
  });

  it("streams verified media and blocks oversized or invalid-MIME upstream responses", async () => {
    process.env.INSTAFLOW_DOWNLOAD_SECRET = "test-download-secret-123456";

    const { token } = createDownloadToken({
      mediaUrl: "https://video.cdninstagram.com/v/t50/clip.mp4",
      filename: "instaflow_reel.mp4",
      contentType: "video/mp4",
      mediaType: "video",
    });

    const okFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]), {
        status: 200,
        headers: {
          "Content-Type": "video/mp4",
          "Content-Length": "8",
        },
      })
    );

    const streamed = await streamAuthorizedMediaDownload(token, {
      fetchOptions: { dnsLookup: PUBLIC_DNS, fetchImpl: okFetch },
      maxBytes: 1024,
    });
    expect(streamed.contentType).toBe("video/mp4");
    expect(streamed.filename).toBe("instaflow_reel.mp4");

    const htmlFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response("<html>not a video</html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      })
    );

    await expect(
      streamAuthorizedMediaDownload(token, {
        fetchOptions: { dnsLookup: PUBLIC_DNS, fetchImpl: htmlFetch },
      })
    ).rejects.toMatchObject<Partial<DownloadError>>({
      status: 415,
      code: "UNSUPPORTED_MEDIA_MIME",
    });

    const oversizedFetch = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(new Uint8Array(2048), {
        status: 200,
        headers: { "Content-Type": "video/mp4" },
      })
    );

    const largeResult = await streamAuthorizedMediaDownload(token, {
      fetchOptions: { dnsLookup: PUBLIC_DNS, fetchImpl: oversizedFetch },
      maxBytes: 512,
    });

    const reader = largeResult.stream.getReader();
    await expect(
      (async () => {
        while (true) {
          const { done } = await reader.read();
          if (done) break;
        }
      })()
    ).rejects.toThrow("MEDIA_TOO_LARGE");
  });
});
