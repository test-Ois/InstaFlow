import { z } from "zod";
import {
  isAllowedConfiguredPartnerHost,
  isAllowedOfficialApiHost,
  safeFetchWithRedirects,
  type UrlSafetyOptions,
} from "@/lib/security/url-safety";
import { validateInstagramUrl } from "@/lib/validation/instagram-url";
import type { InstagramMediaType } from "@/types/downloader";
import type {
  MediaProvider,
  NormalizedInstagramTarget,
  ProviderContext,
  ProviderResolvedItem,
  ProviderResolveOutput,
} from "./types";

const GRAPH_API_TIMEOUT_MS = 8_000;
const MAX_GRAPH_PAGES = 3;

const GraphChildSchema = z.object({
  id: z.string(),
  media_type: z.enum(["IMAGE", "VIDEO", "CAROUSEL_ALBUM"]).optional(),
  media_url: z.string().url().optional(),
  thumbnail_url: z.string().url().optional(),
});

const GraphMediaNodeSchema = z.object({
  id: z.string(),
  media_type: z.enum(["IMAGE", "VIDEO", "CAROUSEL_ALBUM"]),
  media_product_type: z.string().optional(),
  media_url: z.string().url().optional(),
  thumbnail_url: z.string().url().optional(),
  permalink: z.string().url().optional(),
  caption: z.string().optional(),
  timestamp: z.string().optional(),
  username: z.string().optional(),
  children: z
    .object({
      data: z.array(GraphChildSchema),
    })
    .optional(),
});

const GraphMediaListResponseSchema = z.object({
  data: z.array(GraphMediaNodeSchema),
  paging: z
    .object({
      next: z.string().url().optional(),
    })
    .optional(),
});

const BusinessDiscoveryResponseSchema = z.object({
  business_discovery: z
    .object({
      username: z.string().optional(),
      media: z
        .object({
          data: z.array(GraphMediaNodeSchema),
        })
        .optional(),
    })
    .optional(),
});

function inferMimeFromMediaType(mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | undefined): {
  kind: "video" | "image";
  contentType: string;
} {
  if (mediaType === "VIDEO") {
    return { kind: "video", contentType: "video/mp4" };
  }
  return { kind: "image", contentType: "image/jpeg" };
}

function mapInstagramMediaType(
  node: z.infer<typeof GraphMediaNodeSchema>,
  targetKind: NormalizedInstagramTarget["kind"]
): InstagramMediaType {
  if (node.media_type === "CAROUSEL_ALBUM") return "carousel";
  if (node.media_type === "IMAGE") return "image";
  if (node.media_product_type === "REELS" || targetKind === "reel") return "reel";
  return "video";
}

function mapGraphNodeToOutput(
  node: z.infer<typeof GraphMediaNodeSchema>,
  target: NormalizedInstagramTarget,
  providerName: string,
  fallbackUsername?: string
): ProviderResolveOutput {
  const mediaType = mapInstagramMediaType(node, target.kind);
  const items: ProviderResolvedItem[] = [];

  if (node.media_type === "CAROUSEL_ALBUM") {
    const children = node.children?.data ?? [];
    children.forEach((child, idx) => {
      if (!child.media_url) return;
      const inferred = inferMimeFromMediaType(child.media_type);
      items.push({
        id: child.id || `carousel-${idx + 1}`,
        label: `Carousel Item ${idx + 1} (${inferred.kind === "video" ? "Video" : "Photo"})`,
        mediaType: inferred.kind,
        mediaUrl: child.media_url,
        contentType: inferred.contentType,
        thumbnailUrl: child.thumbnail_url ?? (inferred.kind === "image" ? child.media_url : undefined),
      });
    });
  } else if (node.media_url) {
    const inferred = inferMimeFromMediaType(node.media_type);
    items.push({
      id: node.id,
      label:
        mediaType === "reel"
          ? "Instagram Reel (MP4)"
          : inferred.kind === "video"
          ? "Instagram Video (MP4)"
          : "Instagram Photo (JPG)",
      mediaType: inferred.kind,
      mediaUrl: node.media_url,
      contentType: inferred.contentType,
      thumbnailUrl: node.thumbnail_url ?? (inferred.kind === "image" ? node.media_url : undefined),
    });
  }

  if (items.length === 0) {
    return {
      handled: true,
      providerName,
      availability: "unsupported",
      mediaType,
      reasonCode: "META_MEDIA_URL_OMITTED",
      message:
        "Instagram omitted the downloadable media URL for this post. Meta automatically omits media_url for videos with copyrighted/licensed audio or Reels where the creator disabled downloads.",
      caption: node.caption,
      authorUsername: node.username ?? fallbackUsername,
      timestamp: node.timestamp,
      items: [],
      limitationDetail:
        "Per Meta Graph API policy, videos containing licensed Instagram audio or Reels with downloads turned off cannot be retrieved as downloadable files.",
    };
  }

  return {
    handled: true,
    providerName,
    availability: "available",
    mediaType,
    reasonCode: "AUTHORIZED_GRAPH_MEDIA",
    message: "Authorized media options retrieved successfully.",
    previewUrl:
      node.thumbnail_url ??
      (node.media_type === "IMAGE" ? node.media_url : items[0]?.thumbnailUrl),
    caption: node.caption,
    authorUsername: node.username ?? fallbackUsername,
    timestamp: node.timestamp,
    items,
  };
}

/**
 * Official Meta / Instagram Graph API provider.
 * Requires server-side INSTAGRAM_GRAPH_ACCESS_TOKEN and accesses only owned/authorized
 * Professional (Business or Creator) media or permitted Business Discovery posts.
 */
export class InstagramGraphApiProvider implements MediaProvider {
  readonly name = "Instagram Graph API";

  constructor(private readonly safetyOptions: UrlSafetyOptions = {}) {}

  private getConfig() {
    const token = process.env.INSTAGRAM_GRAPH_ACCESS_TOKEN?.trim() || "";
    const host =
      process.env.INSTAGRAM_GRAPH_HOST?.trim() === "graph.facebook.com"
        ? "graph.facebook.com"
        : "graph.instagram.com";
    const apiVersion = (process.env.INSTAGRAM_GRAPH_API_VERSION?.trim() || "v22.0").replace(
      /[^a-zA-Z0-9.]/g,
      ""
    );
    const userId = (process.env.INSTAGRAM_GRAPH_USER_ID?.trim() || "me").replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );
    const enableBusinessDiscovery =
      process.env.INSTAGRAM_ENABLE_BUSINESS_DISCOVERY === "true";

    return { token, host, apiVersion, userId, enableBusinessDiscovery };
  }

  isConfigured(): boolean {
    return this.getConfig().token.length > 0;
  }

  async resolve(
    target: NormalizedInstagramTarget,
    context: ProviderContext = {}
  ): Promise<ProviderResolveOutput> {
    const cfg = this.getConfig();
    if (!cfg.token) {
      return {
        handled: false,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "NOT_CONFIGURED",
        message: "Instagram Graph API credentials are not configured.",
        items: [],
      };
    }

    const fields =
      "id,media_type,media_product_type,media_url,thumbnail_url,permalink,caption,timestamp,username,children{id,media_type,media_url,thumbnail_url}";

    // 1. Check owned/authorized account media matching the permalink shortcode
    let nextUrl: string | undefined =
      `https://${cfg.host}/${cfg.apiVersion}/${encodeURIComponent(cfg.userId)}/media?fields=${encodeURIComponent(fields)}&limit=50`;

    for (let page = 0; page < MAX_GRAPH_PAGES && nextUrl; page += 1) {
      const response = await safeFetchWithRedirects(
        nextUrl,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            Accept: "application/json",
          },
          signal: context.signal,
        },
        isAllowedOfficialApiHost,
        {
          timeoutMs: GRAPH_API_TIMEOUT_MS,
          fetchImpl: context.fetchImpl,
          ...this.safetyOptions,
        }
      );

      if (!response.ok) {
        break;
      }

      const json: unknown = await response.json();
      const parsed = GraphMediaListResponseSchema.safeParse(json);
      if (!parsed.success) {
        break;
      }

      const matched = parsed.data.data.find((item) => {
        if (!item.permalink) return false;
        const check = validateInstagramUrl(item.permalink);
        return check.shortcode === target.shortcode;
      });

      if (matched) {
        return mapGraphNodeToOutput(matched, target, this.name);
      }

      nextUrl = parsed.data.paging?.next;
    }

    // 2. Optional Business Discovery when explicitly enabled and target URL includes a username
    if (
      cfg.enableBusinessDiscovery &&
      cfg.host === "graph.facebook.com" &&
      cfg.userId !== "me" &&
      target.username &&
      /^[A-Za-z0-9._]{1,30}$/.test(target.username)
    ) {
      const bdField = `business_discovery.username(${target.username}){username,media.limit(50){${fields}}}`;
      const bdUrl = `https://graph.facebook.com/${cfg.apiVersion}/${encodeURIComponent(cfg.userId)}?fields=${encodeURIComponent(bdField)}`;

      const bdResponse = await safeFetchWithRedirects(
        bdUrl,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${cfg.token}`,
            Accept: "application/json",
          },
          signal: context.signal,
        },
        isAllowedOfficialApiHost,
        {
          timeoutMs: GRAPH_API_TIMEOUT_MS,
          fetchImpl: context.fetchImpl,
          ...this.safetyOptions,
        }
      );

      if (bdResponse.ok) {
        const bdJson: unknown = await bdResponse.json();
        const bdParsed = BusinessDiscoveryResponseSchema.safeParse(bdJson);
        if (bdParsed.success && bdParsed.data.business_discovery?.media?.data) {
          const matched = bdParsed.data.business_discovery.media.data.find((item) => {
            if (!item.permalink) return false;
            return validateInstagramUrl(item.permalink).shortcode === target.shortcode;
          });
          if (matched) {
            return mapGraphNodeToOutput(
              matched,
              target,
              `${this.name} (Business Discovery)`,
              bdParsed.data.business_discovery.username
            );
          }
        }
      }
    }

    return {
      handled: false,
      providerName: this.name,
      availability: "unavailable",
      mediaType: "unknown",
      reasonCode: "GRAPH_MEDIA_NOT_FOUND",
      message: "Media was not found within the authorized Instagram Graph account scope.",
      items: [],
    };
  }
}

const PartnerResponseSchema = z.object({
  availability: z.enum(["available", "unsupported", "unavailable", "expired"]),
  mediaType: z.enum(["video", "reel", "image", "carousel", "unknown"]).default("unknown"),
  reasonCode: z.string().min(1).max(64).default("PARTNER_RESPONSE"),
  message: z.string().min(1).max(500),
  previewUrl: z.string().url().optional(),
  caption: z.string().max(2200).optional(),
  authorUsername: z.string().max(64).optional(),
  timestamp: z.string().max(64).optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        label: z.string().min(1).max(120),
        mediaType: z.enum(["video", "image"]),
        mediaUrl: z.string().url(),
        contentType: z.string().min(3).max(80),
        fileSizeBytes: z.number().int().positive().optional(),
        resolution: z.string().max(32).optional(),
        thumbnailUrl: z.string().url().optional(),
      })
    )
    .default([]),
});

/**
 * Adapter for an operator-configured, authorized external media provider endpoint.
 * Enforces strict SSRF validation and Zod schema validation on partner responses.
 */
export class AuthorizedPartnerProvider implements MediaProvider {
  readonly name = "Authorized Media Provider";

  constructor(private readonly safetyOptions: UrlSafetyOptions = {}) {}

  private getEndpoint(): { url: string; token: string } {
    return {
      url: process.env.INSTAFLOW_AUTHORIZED_PROVIDER_URL?.trim() || "",
      token: process.env.INSTAFLOW_AUTHORIZED_PROVIDER_TOKEN?.trim() || "",
    };
  }

  isConfigured(): boolean {
    return this.getEndpoint().url.length > 0;
  }

  async resolve(
    target: NormalizedInstagramTarget,
    context: ProviderContext = {}
  ): Promise<ProviderResolveOutput> {
    const { url: endpointUrl, token } = this.getEndpoint();
    if (!endpointUrl) {
      return {
        handled: false,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "NOT_CONFIGURED",
        message: "Authorized partner provider is not configured.",
        items: [],
      };
    }

    let endpointHost: string;
    try {
      endpointHost = new URL(endpointUrl).hostname;
    } catch {
      return {
        handled: false,
        providerName: this.name,
        availability: "error",
        mediaType: "unknown",
        reasonCode: "INVALID_PROVIDER_URL",
        message: "Configured provider URL is invalid.",
        items: [],
      };
    }

    const response = await safeFetchWithRedirects(
      endpointUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          platform: "instagram",
          url: target.normalizedUrl,
          kind: target.kind,
          shortcode: target.shortcode,
        }),
        signal: context.signal,
      },
      (host) => isAllowedConfiguredPartnerHost(host, endpointHost),
      {
        timeoutMs: GRAPH_API_TIMEOUT_MS,
        fetchImpl: context.fetchImpl,
        ...this.safetyOptions,
      }
    );

    if (!response.ok) {
      return {
        handled: false,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "PARTNER_HTTP_ERROR",
        message: "Authorized provider could not resolve this media item.",
        items: [],
      };
    }

    const json: unknown = await response.json();
    const parsed = PartnerResponseSchema.safeParse(json);
    if (!parsed.success) {
      return {
        handled: false,
        providerName: this.name,
        availability: "error",
        mediaType: "unknown",
        reasonCode: "INVALID_PARTNER_PAYLOAD",
        message: "Received an invalid response from the configured media provider.",
        items: [],
      };
    }

    return {
      handled: true,
      providerName: this.name,
      availability: parsed.data.availability,
      mediaType: parsed.data.mediaType,
      reasonCode: parsed.data.reasonCode,
      message: parsed.data.message,
      previewUrl: parsed.data.previewUrl,
      caption: parsed.data.caption,
      authorUsername: parsed.data.authorUsername,
      timestamp: parsed.data.timestamp,
      items: parsed.data.items,
    };
  }
}

const MetaOEmbedResponseSchema = z.object({
  type: z.string(),
  version: z.string().optional(),
  provider_name: z.string().optional(),
  width: z.number().optional(),
  html: z.string().optional(),
});

/**
 * Official Meta oEmbed Read provider.
 * Complies strictly with Meta Platform Terms: oEmbed Read only authorizes live embed
 * rendering and never provides or permits downloadable media extraction.
 */
export class MetaOEmbedProvider implements MediaProvider {
  readonly name = "Meta oEmbed Read";

  constructor(private readonly safetyOptions: UrlSafetyOptions = {}) {}

  private getAccessToken(): string {
    const directToken = process.env.META_OEMBED_ACCESS_TOKEN?.trim();
    if (directToken) return directToken;

    const appId = process.env.META_APP_ID?.trim();
    const appSecret = process.env.META_APP_SECRET?.trim();
    if (appId && appSecret) {
      return `${appId}|${appSecret}`;
    }
    return "";
  }

  isConfigured(): boolean {
    return this.getAccessToken().length > 0;
  }

  async resolve(
    target: NormalizedInstagramTarget,
    context: ProviderContext = {}
  ): Promise<ProviderResolveOutput> {
    const token = this.getAccessToken();
    if (!token) {
      return {
        handled: false,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "NOT_CONFIGURED",
        message: "Meta oEmbed credentials are not configured.",
        items: [],
      };
    }

    const version = (process.env.INSTAGRAM_GRAPH_API_VERSION?.trim() || "v22.0").replace(
      /[^a-zA-Z0-9.]/g,
      ""
    );
    const endpoint = `https://graph.facebook.com/${version}/instagram_oembed?url=${encodeURIComponent(
      target.normalizedUrl
    )}&omitscript=true`;

    const response = await safeFetchWithRedirects(
      endpoint,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        signal: context.signal,
      },
      isAllowedOfficialApiHost,
      {
        timeoutMs: GRAPH_API_TIMEOUT_MS,
        fetchImpl: context.fetchImpl,
        ...this.safetyOptions,
      }
    );

    if (!response.ok) {
      return {
        handled: true,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "OEMBED_UNAVAILABLE",
        message:
          "This post could not be verified via Meta oEmbed. It may be private, age-restricted, or have embeds disabled.",
        items: [],
      };
    }

    const json: unknown = await response.json();
    const parsed = MetaOEmbedResponseSchema.safeParse(json);
    if (!parsed.success) {
      return {
        handled: false,
        providerName: this.name,
        availability: "unavailable",
        mediaType: "unknown",
        reasonCode: "OEMBED_INVALID_RESPONSE",
        message: "Unable to parse Meta oEmbed response.",
        items: [],
      };
    }

    return {
      handled: true,
      providerName: this.name,
      availability: "unsupported",
      mediaType: "embed",
      reasonCode: "OEMBED_EMBED_ONLY",
      message:
        "This public Instagram post is valid for official embed display, but direct file downloading is not authorized through Meta's oEmbed Read API.",
      embedInfo: {
        providerName: parsed.data.provider_name ?? "Instagram",
        width: parsed.data.width,
        type: parsed.data.type,
      },
      limitationDetail:
        "Meta Platform Terms strictly prohibit extracting, caching, or downloading media files from oEmbed responses.",
      items: [],
    };
  }
}

export function createDefaultInstagramProviders(): MediaProvider[] {
  return [
    new InstagramGraphApiProvider(),
    new AuthorizedPartnerProvider(),
    new MetaOEmbedProvider(),
  ];
}
