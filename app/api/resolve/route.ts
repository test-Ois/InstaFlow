import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createDefaultInstagramProviders } from "@/lib/media/instagram-provider";
import { resolveMediaThroughProviders } from "@/lib/media/media-provider";
import {
  buildRateLimitHeaders,
  getClientIp,
  getResolveRateLimitConfig,
  resolveRateLimiter,
} from "@/lib/security/rate-limit";
import { validateInstagramUrl } from "@/lib/validation/instagram-url";
import type { ResolveApiResponse } from "@/types/downloader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;

const ResolveRequestSchema = z.object({
  url: z.string().trim().min(1, "Please paste an Instagram link.").max(2048),
});

function jsonResponse(
  body: ResolveApiResponse,
  status: number,
  extraHeaders: Record<string, string> = {}
) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request.headers);
  const rateResult = resolveRateLimiter.check(clientIp, getResolveRateLimitConfig());
  const rateHeaders = buildRateLimitHeaders(rateResult);

  if (!rateResult.allowed) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: `Too many requests. Please wait ${rateResult.retryAfterSeconds} seconds and try again.`,
        },
      },
      429,
      rateHeaders
    );
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const parsedLength = Number.parseInt(contentLength, 10);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Request payload is too large.",
          },
        },
        413,
        rateHeaders
      );
    }
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "INVALID_REQUEST_BODY",
          message: "Could not read request body.",
        },
      },
      400,
      rateHeaders
    );
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Request payload exceeds the maximum allowed size.",
        },
      },
      413,
      rateHeaders
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBodyText);
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "INVALID_JSON",
          message: "Invalid JSON payload.",
        },
      },
      400,
      rateHeaders
    );
  }

  const schemaResult = ResolveRequestSchema.safeParse(parsedJson);
  if (!schemaResult.success) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "INVALID_INPUT",
          message: schemaResult.error.issues[0]?.message ?? "Please provide a valid URL.",
        },
      },
      400,
      rateHeaders
    );
  }

  const validation = validateInstagramUrl(schemaResult.data.url);
  if (!validation.isValid) {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: validation.code,
          message: validation.message,
        },
      },
      400,
      rateHeaders
    );
  }

  if (!validation.supportedForLookup || !validation.normalizedUrl || !validation.shortcode) {
    return jsonResponse(
      {
        ok: true,
        data: {
          platform: "instagram",
          providerName: "url-validator",
          normalizedUrl: validation.normalizedUrl ?? schemaResult.data.url,
          shortcode: validation.shortcode,
          urlKind: validation.kind,
          mediaType: "unknown",
          availability: "unsupported",
          reasonCode: validation.code,
          message: validation.message,
          options: [],
        },
      },
      200,
      rateHeaders
    );
  }

  try {
    const resolution = await resolveMediaThroughProviders(
      {
        normalizedUrl: validation.normalizedUrl,
        shortcode: validation.shortcode,
        kind: validation.kind,
        username: validation.username,
      },
      createDefaultInstagramProviders(),
      {
        context: { signal: request.signal },
      }
    );

    return jsonResponse(
      {
        ok: true,
        data: resolution,
      },
      200,
      rateHeaders
    );
  } catch {
    return jsonResponse(
      {
        ok: false,
        error: {
          code: "RESOLUTION_ERROR",
          message: "An unexpected error occurred while checking media availability.",
        },
      },
      500,
      rateHeaders
    );
  }
}
