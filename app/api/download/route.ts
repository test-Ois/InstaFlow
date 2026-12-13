import { NextRequest, NextResponse } from "next/server";
import { DownloadError, streamAuthorizedMediaDownload } from "@/lib/media/stream-download";
import {
  buildRateLimitHeaders,
  downloadConcurrencyLimiter,
  downloadRateLimiter,
  getClientIp,
  getDownloadRateLimitConfig,
} from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorJson(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {}
) {
  return NextResponse.json(
    {
      ok: false,
      error: { code, message },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        ...extraHeaders,
      },
    }
  );
}

function attachCleanupToStream(
  source: ReadableStream<Uint8Array>,
  onFinish: () => void
): ReadableStream<Uint8Array> {
  const reader = source.getReader();
  let cleaned = false;
  const finishOnce = () => {
    if (!cleaned) {
      cleaned = true;
      onFinish();
    }
  };

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          finishOnce();
          controller.close();
          return;
        }
        if (value) {
          controller.enqueue(value);
        }
      } catch (err) {
        finishOnce();
        controller.error(err);
      }
    },
    async cancel(reason) {
      try {
        await reader.cancel(reason);
      } finally {
        finishOnce();
      }
    },
  });
}

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request.headers);
  const rateResult = downloadRateLimiter.check(clientIp, getDownloadRateLimitConfig());
  const rateHeaders = buildRateLimitHeaders(rateResult);

  if (!rateResult.allowed) {
    return errorJson(
      429,
      "RATE_LIMIT_EXCEEDED",
      `Too many download requests. Please wait ${rateResult.retryAfterSeconds} seconds and try again.`,
      rateHeaders
    );
  }

  // Strictly reject arbitrary URL parameters — only signed download tickets are permitted
  if (request.nextUrl.searchParams.has("url")) {
    return errorJson(
      400,
      "UNSUPPORTED_PARAMETER",
      "Direct URL downloading is disabled. Use a signed ticket from /api/resolve.",
      rateHeaders
    );
  }

  const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!token) {
    return errorJson(400, "MISSING_TOKEN", "Missing download ticket.", rateHeaders);
  }

  const releaseConcurrency = downloadConcurrencyLimiter.acquire(clientIp);
  if (!releaseConcurrency) {
    return errorJson(
      429,
      "CONCURRENCY_LIMIT_EXCEEDED",
      "Too many active downloads in progress. Please wait for an active transfer to complete.",
      rateHeaders
    );
  }

  try {
    const result = await streamAuthorizedMediaDownload(token, {
      signal: request.signal,
    });

    const guardedStream = attachCleanupToStream(result.stream, releaseConcurrency);
    const encodedFilename = encodeURIComponent(result.filename);

    const headers: Record<string, string> = {
      ...rateHeaders,
      "Content-Type": result.contentType,
      "Content-Disposition": `attachment; filename="${result.filename}"; filename*=UTF-8''${encodedFilename}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store, max-age=0",
      "Cross-Origin-Resource-Policy": "same-origin",
    };

    if (result.contentLength !== null) {
      headers["Content-Length"] = String(result.contentLength);
    }

    return new NextResponse(guardedStream, {
      status: 200,
      headers,
    });
  } catch (err) {
    releaseConcurrency();

    if (err instanceof DownloadError) {
      return errorJson(err.status, err.code, err.message, rateHeaders);
    }

    return errorJson(
      500,
      "DOWNLOAD_FAILED",
      "Unable to complete media transfer. Please try again.",
      rateHeaders
    );
  }
}
