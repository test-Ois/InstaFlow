"use client";

import * as React from "react";
import { ExternalLink, Film, Image as ImageIcon, Layers, ShieldCheck } from "lucide-react";
import { GlassLinkButton } from "@/components/ui/glass-button";
import type { MediaResolutionData } from "@/types/downloader";

export interface MediaPreviewProps {
  data: MediaResolutionData;
}

const mediaTypeLabels: Record<MediaResolutionData["mediaType"], string> = {
  reel: "Instagram Reel",
  video: "Video Post",
  image: "Photo Post",
  carousel: "Carousel Album",
  embed: "Official Embed",
  unknown: "Instagram Media",
};

export function MediaPreview({ data }: MediaPreviewProps) {
  const [failedPreviewUrl, setFailedPreviewUrl] = React.useState<string | null>(null);
  const imgFailed = Boolean(data.previewUrl && failedPreviewUrl === data.previewUrl);

  const MediaIcon =
    data.mediaType === "carousel"
      ? Layers
      : data.mediaType === "image"
      ? ImageIcon
      : Film;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-[#111116]/80 p-4 sm:flex-row sm:items-center">
      <div className="relative flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#17171C] sm:h-28 sm:w-28">
        {data.previewUrl && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.previewUrl}
            alt={data.caption ? `Preview for ${data.caption.slice(0, 60)}` : "Instagram media preview"}
            referrerPolicy="no-referrer"
            onError={() => setFailedPreviewUrl(data.previewUrl ?? null)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-[#71717A]">
            <MediaIcon className="h-7 w-7 text-[#F77737]/80" aria-hidden="true" />
            <span className="text-[11px] uppercase tracking-wider">Preview</span>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-xs font-medium text-white">
            <MediaIcon className="h-3.5 w-3.5 text-[#F77737]" aria-hidden="true" />
            {mediaTypeLabels[data.mediaType]}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-200">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            {data.providerName}
          </span>
          {data.authorUsername && (
            <span className="text-xs font-medium text-[#A5A5AD]">@{data.authorUsername}</span>
          )}
        </div>

        {data.caption ? (
          <p className="line-clamp-2 text-sm text-[#E4E4E7] leading-relaxed">{data.caption}</p>
        ) : (
          <p className="text-sm text-[#A5A5AD]">
            Shortcode: <code className="text-white">{data.shortcode ?? "N/A"}</code>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <GlassLinkButton
            href={data.normalizedUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="pill"
            size="sm"
          >
            <span>Open on Instagram</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </GlassLinkButton>
        </div>
      </div>
    </div>
  );
}
