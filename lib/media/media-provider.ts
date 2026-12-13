import {
  assertSafeRemoteUrl,
  createDownloadToken,
  isAllowedMediaHost,
  sanitizeFilename,
  type UrlSafetyOptions,
} from "@/lib/security/url-safety";
import type { DownloadOption, MediaResolutionData } from "@/types/downloader";
import type {
  MediaProvider,
  NormalizedInstagramTarget,
  ProviderContext,
  ProviderResolveOutput,
} from "./types";

const ALLOWED_MEDIA_MIME_PREFIXES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

function isAllowedDeclaredMime(contentType: string): boolean {
  const base = (contentType.split(";")[0] ?? "").trim().toLowerCase();
  return ALLOWED_MEDIA_MIME_PREFIXES.includes(base);
}

/**
 * Converts provider-returned media items into signed, short-lived DownloadOption entries
 * after verifying every media URL against the CDN host allowlist and SSRF DNS protections.
 */
async function buildSignedOptions(
  target: NormalizedInstagramTarget,
  output: ProviderResolveOutput,
  safetyOptions?: UrlSafetyOptions
): Promise<DownloadOption[]> {
  const options: DownloadOption[] = [];

  for (let i = 0; i < output.items.length; i += 1) {
    const item = output.items[i];
    if (!item) continue;

    const normalizedMime = isAllowedDeclaredMime(item.contentType)
      ? (item.contentType.split(";")[0] ?? "application/octet-stream").trim().toLowerCase()
      : item.mediaType === "image"
      ? "image/jpeg"
      : "video/mp4";

    try {
      await assertSafeRemoteUrl(item.mediaUrl, isAllowedMediaHost, safetyOptions);
    } catch {
      // Skip any upstream media URL that fails host allowlisting or SSRF checks
      continue;
    }

    let safeThumbnailUrl: string | undefined;
    if (item.thumbnailUrl) {
      try {
        await assertSafeRemoteUrl(item.thumbnailUrl, isAllowedMediaHost, safetyOptions);
        safeThumbnailUrl = item.thumbnailUrl;
      } catch {
        safeThumbnailUrl = undefined;
      }
    }

    const baseName = `instaflow_${target.kind}_${target.shortcode}_${i + 1}`;
    const filename = sanitizeFilename(baseName, baseName, normalizedMime);
    const { token, expiresAt } = createDownloadToken({
      mediaUrl: item.mediaUrl,
      filename,
      contentType: normalizedMime,
      mediaType: item.mediaType,
    });

    options.push({
      id: item.id || `option-${i + 1}`,
      label: item.label,
      mediaType: item.mediaType,
      contentType: normalizedMime,
      filename,
      downloadToken: token,
      fileSizeBytes: item.fileSizeBytes,
      resolution: item.resolution,
      thumbnailUrl: safeThumbnailUrl,
      expiresAt,
    });
  }

  return options;
}

/**
 * Resolves an Instagram link through an ordered chain of authorized MediaProvider adapters.
 * Never fabricates or mocks media URLs; returns an honest unsupported/unavailable response
 * when no configured provider yields an authorized downloadable file.
 */
export async function resolveMediaThroughProviders(
  target: NormalizedInstagramTarget,
  providers: MediaProvider[],
  options: {
    context?: ProviderContext;
    urlSafetyOptions?: UrlSafetyOptions;
  } = {}
): Promise<MediaResolutionData> {
  const configuredProviders = providers.filter((provider) => provider.isConfigured());

  if (configuredProviders.length === 0) {
    return {
      platform: "instagram",
      providerName: "official-policy-guard",
      normalizedUrl: target.normalizedUrl,
      shortcode: target.shortcode,
      urlKind: target.kind,
      mediaType: "unknown",
      availability: "unsupported",
      reasonCode: "NO_AUTHORIZED_PROVIDER_CONFIGURED",
      message:
        "Direct download is unavailable because no authorized Instagram Graph API or partner media provider is configured on this server.",
      limitationDetail:
        "Meta does not allow unauthenticated public media extraction. Configure INSTAGRAM_GRAPH_ACCESS_TOKEN (for owned/authorized Professional account media) or an authorized partner endpoint in server environment variables.",
      options: [],
    };
  }

  let fallbackOutput: ProviderResolveOutput | null = null;

  for (const provider of configuredProviders) {
    let output: ProviderResolveOutput;
    try {
      output = await provider.resolve(target, options.context);
    } catch {
      continue;
    }

    if (!output.handled) {
      continue;
    }

    if (output.availability === "available" && output.items.length > 0) {
      const signedOptions = await buildSignedOptions(
        target,
        output,
        options.urlSafetyOptions
      );

      if (signedOptions.length === 0) {
        return {
          platform: "instagram",
          providerName: output.providerName,
          normalizedUrl: target.normalizedUrl,
          shortcode: target.shortcode,
          urlKind: target.kind,
          mediaType: output.mediaType,
          availability: "unavailable",
          reasonCode: "MEDIA_URL_FAILED_SAFETY_CHECK",
          message:
            "The upstream media source did not pass host allowlist and SSRF safety verification.",
          options: [],
        };
      }

      let safePreviewUrl: string | undefined;
      if (output.previewUrl) {
        try {
          await assertSafeRemoteUrl(
            output.previewUrl,
            isAllowedMediaHost,
            options.urlSafetyOptions
          );
          safePreviewUrl = output.previewUrl;
        } catch {
          safePreviewUrl = undefined;
        }
      }

      return {
        platform: "instagram",
        providerName: output.providerName,
        normalizedUrl: target.normalizedUrl,
        shortcode: target.shortcode,
        urlKind: target.kind,
        mediaType: output.mediaType,
        availability: "available",
        reasonCode: output.reasonCode,
        message: output.message,
        previewUrl: safePreviewUrl ?? signedOptions[0]?.thumbnailUrl,
        caption: output.caption,
        authorUsername: output.authorUsername,
        timestamp: output.timestamp,
        options: signedOptions,
      };
    }

    // Keep the most informative non-downloadable outcome (e.g., copyright omission or oEmbed notice)
    if (!fallbackOutput) {
      fallbackOutput = output;
    }
  }

  if (fallbackOutput) {
    return {
      platform: "instagram",
      providerName: fallbackOutput.providerName,
      normalizedUrl: target.normalizedUrl,
      shortcode: target.shortcode,
      urlKind: target.kind,
      mediaType: fallbackOutput.mediaType,
      availability: fallbackOutput.availability,
      reasonCode: fallbackOutput.reasonCode,
      message: fallbackOutput.message,
      caption: fallbackOutput.caption,
      authorUsername: fallbackOutput.authorUsername,
      timestamp: fallbackOutput.timestamp,
      embedInfo: fallbackOutput.embedInfo,
      limitationDetail: fallbackOutput.limitationDetail,
      options: [],
    };
  }

  return {
    platform: "instagram",
    providerName: configuredProviders.map((p) => p.name).join(", "),
    normalizedUrl: target.normalizedUrl,
    shortcode: target.shortcode,
    urlKind: target.kind,
    mediaType: "unknown",
    availability: "unavailable",
    reasonCode: "MEDIA_NOT_ACCESSIBLE",
    message:
      "This Instagram link could not be resolved through the configured authorized providers. It may belong to another account, be private, or have downloads restricted.",
    options: [],
  };
}
