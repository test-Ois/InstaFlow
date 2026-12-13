"use client";

import * as React from "react";
import { GlassCard, GlassCardContent } from "@/components/ui/glass-card";
import { useToast } from "@/components/ui/toast";
import { useClipboard } from "@/hooks/use-clipboard";
import { useDownloader } from "@/hooks/use-downloader";
import { DownloadResult } from "./DownloadResult";
import { UrlInput } from "./UrlInput";
import type { DownloadOption } from "@/types/downloader";

export function DownloaderForm() {
  const { toast } = useToast();
  const { isReading, readFromClipboard } = useClipboard();
  const {
    urlInput,
    setUrlInput,
    clearInput,
    submitUrl,
    startDownload,
    cancelDownload,
    state,
    validationMessage,
    result,
    errorMessage,
    progress,
  } = useDownloader();

  const isBusy = state === "validating" || state === "processing";

  const handleSubmit = React.useCallback(async () => {
    const nextState = await submitUrl();
    if (nextState === "success") {
      toast({ tone: "success", title: "Download options ready" });
    } else if (nextState === "invalid_url") {
      toast({ tone: "warning", title: "Enter a valid Instagram link" });
    } else if (nextState === "error") {
      toast({ tone: "error", title: "Could not check this link" });
    }
  }, [submitUrl, toast]);

  const handlePaste = React.useCallback(async () => {
    const clip = await readFromClipboard();
    if (!clip.ok) {
      toast({ tone: "info", title: "Paste the link manually", description: clip.error });
      return;
    }
    setUrlInput(clip.text);
    toast({ tone: "success", title: "Link pasted", durationMs: 1800 });
  }, [readFromClipboard, setUrlInput, toast]);

  const handleDownload = React.useCallback(
    async (option: DownloadOption) => {
      const outcome = await startDownload(option);
      if (outcome.ok) {
        toast({ tone: "success", title: "Download complete" });
      } else if (outcome.state === "expired") {
        toast({ tone: "warning", title: "Download link expired", description: outcome.message });
      } else if (outcome.state === "cancelled") {
        toast({ tone: "info", title: "Download cancelled" });
      } else {
        toast({ tone: "error", title: "Download interrupted", description: outcome.message });
      }
    },
    [startDownload, toast]
  );

  const loadingLabel =
    state === "validating" ? "Validating link" : "Checking media";

  return (
    <GlassCard elevated ambientHighlight className="mx-auto w-full max-w-3xl">
      <GlassCardContent className="p-5 sm:p-8">
        <UrlInput
          value={urlInput}
          onChange={setUrlInput}
          onSubmit={handleSubmit}
          onPaste={handlePaste}
          onClear={clearInput}
          isBusy={isBusy}
          isReadingClipboard={isReading}
          loadingLabel={loadingLabel}
          validationError={validationMessage}
        />

        <DownloadResult
          state={state}
          result={result}
          errorMessage={errorMessage}
          progress={progress}
          onDownload={handleDownload}
          onCancelDownload={cancelDownload}
          onRetry={() => void handleSubmit()}
          onReset={clearInput}
        />
      </GlassCardContent>
    </GlassCard>
  );
}
