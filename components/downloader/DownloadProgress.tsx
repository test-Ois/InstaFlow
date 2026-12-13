"use client";

import * as React from "react";
import { DownloadCloud, XCircle } from "lucide-react";
import { formatBytes } from "@/lib/utils";
import { GlassDangerButton } from "@/components/ui/glass-button";
import type { DownloadProgressState } from "@/types/downloader";

export interface DownloadProgressProps {
  progress: DownloadProgressState;
  onCancel: () => void;
}

export function DownloadProgress({ progress, onCancel }: DownloadProgressProps) {
  const isDeterminate = progress.percent !== null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-white/15 bg-[#111116]/85 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E1306C]/15 border border-[#E1306C]/30">
            <DownloadCloud className="h-4 w-4 text-[#F77737]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {progress.filename ?? "Downloading media..."}
            </p>
            <p className="text-xs text-[#A5A5AD]">
              {formatBytes(progress.loadedBytes)}
              {progress.totalBytes ? ` of ${formatBytes(progress.totalBytes)}` : " transferred"}
              {isDeterminate ? ` (${progress.percent}%)` : ""}
            </p>
          </div>
        </div>

        <GlassDangerButton size="sm" onClick={onCancel} aria-label="Cancel active download">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Cancel</span>
        </GlassDangerButton>
      </div>

      <div
        className="relative h-2 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isDeterminate ? (progress.percent ?? 0) : undefined}
        aria-label="Media download progress"
      >
        {isDeterminate ? (
          <div
            className="h-full rounded-full brand-gradient-bar transition-[width] duration-150 ease-out"
            style={{ width: `${Math.max(4, progress.percent ?? 0)}%` }}
          />
        ) : (
          <div className="h-full w-1/2 rounded-full brand-gradient-bar animate-glass-shimmer" />
        )}
      </div>
    </div>
  );
}
