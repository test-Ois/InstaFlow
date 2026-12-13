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
      toast({
        tone: "success",
        title: "Media options ready",
        description: "Preview verified and select a permitted download below.",
      });
    } else if (nextState === "invalid_url") {
      toast({
        tone: "warning",
        title: "Check your link",
        description: "Only official Instagram post, Reel, or video URLs are accepted.",
      });
    } else if (nextState === "error") {
      toast({
        tone: "error",
        title: "Availability check failed",
        description: "Please verify your connection or try again shortly.",
      });
    }
  }, [submitUrl, toast]);

  const handlePaste = React.useCallback(async () => {
    const clip = await readFromClipboard();
    if (!clip.ok) {
      toast({
        tone: "info",
        title: "Paste manually",
        description: clip.error,
      });
      return;
    }
    setUrlInput(clip.text);
    toast({
      tone: "success",
      title: "Link pasted",
      description: "Click Get Download Options to check availability.",
      durationMs: 2600,
    });
  }, [readFromClipboard, setUrlInput, toast]);

  const handleDownload = React.useCallback(
    async (option: DownloadOption) => {
      const outcome = await startDownload(option);
      if (outcome.ok) {
        toast({
          tone: "success",
          title: "Download complete",
          description: outcome.message,
        });
      } else if (outcome.state === "expired") {
        toast({
          tone: "warning",
          title: "Media URL expired",
          description: outcome.message,
        });
      } else if (outcome.state === "cancelled") {
        toast({
          tone: "info",
          title: "Download cancelled",
        });
      } else {
        toast({
          tone: "error",
          title: "Download interrupted",
          description: outcome.message,
        });
      }
    },
    [startDownload, toast]
  );

  const loadingLabel =
    state === "validating" ? "Validating..." : "Checking Availability...";

  return (
    <GlassCard
      elevated
      ambientHighlight
      className="mx-auto w-full max-w-3xl"
    >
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
