"use client";

import * as React from "react";
import { Download, Film, Image as ImageIcon } from "lucide-react";
import { formatBytes } from "@/lib/utils";
import { GlassPrimaryButton } from "@/components/ui/glass-button";
import type { DownloadOption } from "@/types/downloader";

export interface DownloadOptionsProps {
  options: DownloadOption[];
  activeOptionId: string | null;
  isDownloading: boolean;
  onDownload: (option: DownloadOption) => void;
}

function getFormatExtension(contentType: string): string {
  const lower = contentType.toLowerCase();
  if (lower.includes("mp4")) return "MP4";
  if (lower.includes("webm")) return "WEBM";
  if (lower.includes("png")) return "PNG";
  if (lower.includes("webp")) return "WEBP";
  if (lower.includes("jpeg") || lower.includes("jpg")) return "JPG";
  return "FILE";
}

export function DownloadOptions({
  options,
  activeOptionId,
  isDownloading,
  onDownload,
}: DownloadOptionsProps) {
  if (options.length === 0) return null;

  return (
    <div className="space-y-2.5" aria-label="Available download options">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-[#A5A5AD]">
          Permitted Download Options ({options.length})
        </h3>
      </div>

      <ul className="space-y-2.5">
        {options.map((option) => {
          const isThisDownloading = isDownloading && activeOptionId === option.id;
          const Icon = option.mediaType === "image" ? ImageIcon : Film;
          const formatLabel = getFormatExtension(option.contentType);

          return (
            <li
              key={option.id}
              className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-[#202027]/75 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06]">
                  <Icon className="h-4.5 w-4.5 text-[#F77737]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{option.label}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#A5A5AD]">
                    <span className="rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-white">
                      {formatLabel}
                    </span>
                    {option.resolution && (
                      <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[11px]">
                        {option.resolution}
                      </span>
                    )}
                    {typeof option.fileSizeBytes === "number" && (
                      <span>{formatBytes(option.fileSizeBytes)}</span>
                    )}
                    <span className="truncate max-w-full sm:max-w-[200px] text-[#71717A]">
                      {option.filename}
                    </span>
                  </div>
                </div>
              </div>

              <GlassPrimaryButton
                size="md"
                onClick={() => onDownload(option)}
                isLoading={isThisDownloading}
                loadingText="Downloading..."
                disabled={isDownloading && !isThisDownloading}
                className="w-full sm:w-auto shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download</span>
              </GlassPrimaryButton>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
