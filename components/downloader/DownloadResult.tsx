"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import {
  GlassPrimaryButton,
  GlassSecondaryButton,
} from "@/components/ui/glass-button";
import { DownloadOptions } from "./DownloadOptions";
import { DownloadProgress } from "./DownloadProgress";
import { MediaPreview } from "./MediaPreview";
import type {
  DownloadOption,
  DownloadProgressState,
  DownloaderInterfaceState,
  MediaResolutionData,
} from "@/types/downloader";

export interface DownloadResultProps {
  state: DownloaderInterfaceState;
  result: MediaResolutionData | null;
  errorMessage: string | null;
  progress: DownloadProgressState;
  onDownload: (option: DownloadOption) => void;
  onCancelDownload: () => void;
  onRetry: () => void;
  onReset: () => void;
}

function ProcessingSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4 rounded-2xl border border-white/15 bg-[#111116]/75 p-4" aria-busy="true">
      <div className="flex items-center gap-2.5 text-sm text-[#A5A5AD]">
        <span className="inline-block h-2 w-2 rounded-full bg-[#F77737] animate-pulse" />
        <span>{label}</span>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative h-32 w-full overflow-hidden rounded-xl bg-white/[0.06] sm:h-24 sm:w-24 shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-glass-shimmer" />
        </div>
        <div className="flex-1 space-y-2.5">
          <div className="relative h-4 w-36 overflow-hidden rounded-lg bg-white/[0.08]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-glass-shimmer" />
          </div>
          <div className="relative h-4 w-full max-w-md overflow-hidden rounded-lg bg-white/[0.06]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-glass-shimmer" />
          </div>
          <div className="relative h-9 w-40 overflow-hidden rounded-xl bg-white/[0.08]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-glass-shimmer" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DownloadResult({
  state,
  result,
  errorMessage,
  progress,
  onDownload,
  onCancelDownload,
  onRetry,
  onReset,
}: DownloadResultProps) {
  const prefersReducedMotion = useReducedMotion();

  if (state === "idle") {
    return null;
  }

  const motionProps = {
    initial: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 },
    animate: prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 },
    exit: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 },
    transition: { duration: prefersReducedMotion ? 0.01 : 0.22, ease: "easeOut" as const },
  };

  return (
    <AnimatePresence mode="wait">
      {(state === "validating" || state === "processing") && (
        <motion.div key="loading-state" {...motionProps} className="mt-6">
          <ProcessingSkeleton
            label={
              state === "validating"
                ? "Validating Instagram link format..."
                : "Checking authorized media availability..."
            }
          />
        </motion.div>
      )}

      {state === "invalid_url" && (
        <motion.div
          key="invalid-url-state"
          {...motionProps}
          className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-500/[0.08] p-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-medium text-white">Invalid Instagram URL</p>
              <p className="text-[#E4E4E7]/85">
                Please enter a valid <code className="text-white">instagram.com</code> or{" "}
                <code className="text-white">instagr.am</code> post, Reel, or video link.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {state === "unsupported" && result && (
        <motion.div
          key="unsupported-state"
          {...motionProps}
          className="mt-6 rounded-2xl border border-[#FCAF45]/30 bg-[#FCAF45]/[0.07] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#FCAF45]" aria-hidden="true" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-white">Media Unavailable for Download</p>
              <p className="text-[#E4E4E7]/90 leading-relaxed">{result.message}</p>
              {result.limitationDetail && (
                <p className="text-xs text-[#A5A5AD] leading-relaxed">
                  {result.limitationDetail}
                </p>
              )}
              {result.embedInfo && (
                <p className="text-xs text-[#A5A5AD] leading-relaxed">
                  Official oEmbed metadata was recognized ({result.embedInfo.providerName},{" "}
                  {result.embedInfo.type}), which only authorizes live embed display rather than
                  file extraction.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <GlassSecondaryButton size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Another Link</span>
            </GlassSecondaryButton>
          </div>
        </motion.div>
      )}

      {state === "expired" && (
        <motion.div
          key="expired-state"
          {...motionProps}
          className="mt-6 rounded-2xl border border-[#F77737]/35 bg-[#F77737]/[0.08] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#F77737]" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-white">Download Link Expired</p>
              <p className="text-[#E4E4E7]/90 leading-relaxed">
                Signed Instagram media links expire automatically for security. Refresh availability
                to obtain a new authorized download ticket.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <GlassPrimaryButton size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh Availability</span>
            </GlassPrimaryButton>
            <GlassSecondaryButton size="sm" onClick={onReset}>
              <span>Clear</span>
            </GlassSecondaryButton>
          </div>
        </motion.div>
      )}

      {state === "error" && (
        <motion.div
          key="error-state"
          {...motionProps}
          className="mt-6 rounded-2xl border border-rose-400/35 bg-rose-500/[0.09] p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-white">Unable to Complete Request</p>
              <p className="text-[#E4E4E7]/90 leading-relaxed">
                {errorMessage ?? "An unexpected error occurred while processing your link."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <GlassPrimaryButton size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </GlassPrimaryButton>
            <GlassSecondaryButton size="sm" onClick={onReset}>
              <span>Reset</span>
            </GlassSecondaryButton>
          </div>
        </motion.div>
      )}

      {(state === "success" || state === "downloading" || state === "completed") && result && (
        <motion.div key="result-state" {...motionProps} className="mt-6 space-y-4">
          {state === "completed" && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <CheckCircle2 className="mt-0.5 sm:mt-0 h-4.5 w-4.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words text-emerald-100 font-medium">
                  Download completed for {progress.filename ?? "media file"}.
                </span>
              </div>
              <GlassSecondaryButton size="sm" onClick={onReset} className="self-start sm:self-auto shrink-0">
                <span>New Link</span>
              </GlassSecondaryButton>
            </div>
          )}

          <MediaPreview data={result} />

          {state === "downloading" && (
            <DownloadProgress progress={progress} onCancel={onCancelDownload} />
          )}

          <DownloadOptions
            options={result.options}
            activeOptionId={progress.optionId}
            isDownloading={state === "downloading"}
            onDownload={onDownload}
          />

          {state === "success" && (
            <div className="flex justify-end">
              <GlassSecondaryButton size="sm" onClick={onReset}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check Another Link</span>
              </GlassSecondaryButton>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
