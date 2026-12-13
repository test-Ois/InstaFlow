import {
  isAllowedMediaHost,
  safeFetchWithRedirects,
  sanitizeFilename,
  verifyDownloadToken,
  type SafeFetchOptions,
} from "@/lib/security/url-safety";

const DEFAULT_MAX_DOWNLOAD_BYTES = 50 * 1024 * 1024; // 50 MB safe serverless limit
const DEFAULT_DOWNLOAD_TIMEOUT_MS = 25_000;

const ALLOWED_RESPONSE_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/octet-stream",
]);

export function getMaxDownloadBytes(): number {
  const raw = process.env.INSTAFLOW_MAX_DOWNLOAD_BYTES?.trim();
  if (!raw) return DEFAULT_MAX_DOWNLOAD_BYTES;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_MAX_DOWNLOAD_BYTES;
  }
  return Math.min(parsed, 100 * 1024 * 1024);
}

export class DownloadError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "DownloadError";
  }
}

export interface StreamDownloadResult {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  filename: string;
  contentLength: number | null;
}

/**
 * Streams an authorized media download from a verified Instagram CDN URL without
 * buffering the full file in memory, enforcing size caps, MIME allowlists,
 * SSRF/redirect safety, and abort propagation.
 */
export async function streamAuthorizedMediaDownload(
  token: string,
  options: {
    signal?: AbortSignal;
    fetchOptions?: SafeFetchOptions;
    maxBytes?: number;
  } = {}
): Promise<StreamDownloadResult> {
  const verified = verifyDownloadToken(token);
  if (!verified.ok) {
    if (verified.code === "EXPIRED_TOKEN") {
      throw new DownloadError(
        410,
        "EXPIRED_TOKEN",
        "This download link has expired. Refresh availability to generate a fresh link."
      );
    }
    throw new DownloadError(
      403,
      "INVALID_TOKEN",
      "Invalid or unauthorized download ticket."
    );
  }

  const maxBytes = options.maxBytes ?? getMaxDownloadBytes();
  const { mediaUrl, filename, contentType: tokenMime } = verified.payload;

  let upstream: Response;
  try {
    upstream = await safeFetchWithRedirects(
      mediaUrl,
      {
        method: "GET",
        headers: {
          Accept: "video/*,image/*;q=0.9,*/*;q=0.1",
        },
        signal: options.signal,
      },
      isAllowedMediaHost,
      {
        timeoutMs: DEFAULT_DOWNLOAD_TIMEOUT_MS,
        ...options.fetchOptions,
      }
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new DownloadError(499, "DOWNLOAD_ABORTED", "Download was cancelled.");
    }
    if (err instanceof Error && err.message.startsWith("UNSAFE_")) {
      throw new DownloadError(
        403,
        "UNSAFE_MEDIA_DESTINATION",
        "Blocked unsafe upstream media destination."
      );
    }
    throw new DownloadError(
      502,
      "UPSTREAM_FETCH_FAILED",
      "Could not reach upstream media host. Please try refreshing availability."
    );
  }

  if (upstream.status === 403 || upstream.status === 404 || upstream.status === 410) {
    await upstream.body?.cancel().catch(() => undefined);
    throw new DownloadError(
      410,
      "UPSTREAM_EXPIRED",
      "The upstream Instagram CDN link has expired or is no longer available."
    );
  }

  if (!upstream.ok || !upstream.body) {
    await upstream.body?.cancel().catch(() => undefined);
    throw new DownloadError(
      502,
      "UPSTREAM_UNAVAILABLE",
      "Upstream media server returned an unexpected response."
    );
  }

  const upstreamMimeRaw = (upstream.headers.get("content-type")?.split(";")[0] ?? "")
    .trim()
    .toLowerCase();

  if (upstreamMimeRaw && !ALLOWED_RESPONSE_MIMES.has(upstreamMimeRaw)) {
    await upstream.body.cancel().catch(() => undefined);
    throw new DownloadError(
      415,
      "UNSUPPORTED_MEDIA_MIME",
      "Upstream response did not match an allowed media content type."
    );
  }

  const resolvedMime =
    upstreamMimeRaw && upstreamMimeRaw !== "application/octet-stream"
      ? upstreamMimeRaw
      : tokenMime;

  const contentLengthHeader = upstream.headers.get("content-length");
  const parsedLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;
  const contentLength =
    Number.isFinite(parsedLength) && parsedLength >= 0 ? parsedLength : null;

  if (contentLength !== null && contentLength > maxBytes) {
    await upstream.body.cancel().catch(() => undefined);
    throw new DownloadError(
      413,
      "MEDIA_TOO_LARGE",
      `This media file exceeds the maximum supported transfer size (${Math.round(
        maxBytes / (1024 * 1024)
      )} MB).`
    );
  }

  const safeFilename = sanitizeFilename(filename, "instaflow_media", resolvedMime);
  const reader = upstream.body.getReader();
  let totalRead = 0;

  const boundedStream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        if (value) {
          totalRead += value.byteLength;
          if (totalRead > maxBytes) {
            await reader.cancel("MEDIA_TOO_LARGE").catch(() => undefined);
            controller.error(new Error("MEDIA_TOO_LARGE"));
            return;
          }
          controller.enqueue(value);
        }
      } catch (err) {
        await reader.cancel().catch(() => undefined);
        controller.error(err);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason).catch(() => undefined);
    },
  });

  return {
    stream: boundedStream,
    contentType: resolvedMime,
    filename: safeFilename,
    contentLength,
  };
}
