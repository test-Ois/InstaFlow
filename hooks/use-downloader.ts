"use client";

import * as React from "react";
import { validateInstagramUrl } from "@/lib/validation/instagram-url";
import type {
  DownloadOption,
  DownloadProgressState,
  DownloaderInterfaceState,
  MediaResolutionData,
  ResolveApiResponse,
} from "@/types/downloader";

const INITIAL_PROGRESS: DownloadProgressState = {
  optionId: null,
  filename: null,
  loadedBytes: 0,
  totalBytes: null,
  percent: null,
};

const RESOLVE_TIMEOUT_MS = 20_000;

export function useDownloader() {
  const [urlInput, setUrlInputState] = React.useState("");
  const [state, setState] = React.useState<DownloaderInterfaceState>("idle");
  const [validationMessage, setValidationMessage] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<MediaResolutionData | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState<DownloadProgressState>(INITIAL_PROGRESS);

  const resolveAbortRef = React.useRef<AbortController | null>(null);
  const downloadAbortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      resolveAbortRef.current?.abort();
      downloadAbortRef.current?.abort();
    };
  }, []);

  const setUrlInput = React.useCallback((nextValue: string) => {
    setUrlInputState(nextValue);

    if (!nextValue.trim()) {
      setState((prev) =>
        prev === "invalid_url" || prev === "error" || prev === "unsupported" ? "idle" : prev
      );
      setValidationMessage(null);
      setErrorMessage(null);
      return;
    }

    const check = validateInstagramUrl(nextValue);
    if (check.isValid) {
      setValidationMessage(null);
      setState((prev) => (prev === "invalid_url" ? "idle" : prev));
    } else {
      setState((prev) => {
        if (prev === "invalid_url") {
          setValidationMessage(check.message);
        }
        return prev;
      });
    }
  }, []);

  const clearInput = React.useCallback(() => {
    resolveAbortRef.current?.abort();
    downloadAbortRef.current?.abort();
    setUrlInputState("");
    setState("idle");
    setValidationMessage(null);
    setResult(null);
    setErrorMessage(null);
    setProgress(INITIAL_PROGRESS);
  }, []);

  const submitUrl = React.useCallback(
    async (overrideUrl?: string): Promise<DownloaderInterfaceState> => {
      const targetRaw = (overrideUrl ?? urlInput).trim();
      if (overrideUrl !== undefined) {
        setUrlInputState(overrideUrl);
      }

      resolveAbortRef.current?.abort();
      downloadAbortRef.current?.abort();
      setProgress(INITIAL_PROGRESS);
      setErrorMessage(null);
      setResult(null);

      setState("validating");
      const validation = validateInstagramUrl(targetRaw);

      if (!validation.isValid) {
        setState("invalid_url");
        setValidationMessage(validation.message);
        return "invalid_url";
      }

      if (!validation.supportedForLookup || !validation.normalizedUrl) {
        setValidationMessage(null);
        setResult({
          platform: "instagram",
          providerName: "url-validator",
          normalizedUrl: validation.normalizedUrl ?? targetRaw,
          shortcode: validation.shortcode,
          urlKind: validation.kind,
          mediaType: "unknown",
          availability: "unsupported",
          reasonCode: validation.code,
          message: validation.message,
          options: [],
        });
        setState("unsupported");
        return "unsupported";
      }

      setValidationMessage(null);
      setState("processing");

      const controller = new AbortController();
      resolveAbortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), RESOLVE_TIMEOUT_MS);

      try {
        const response = await fetch("/api/resolve", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ url: validation.normalizedUrl }),
          signal: controller.signal,
        });

        let payload: ResolveApiResponse | null = null;
        try {
          payload = (await response.json()) as ResolveApiResponse;
        } catch {
          payload = null;
        }

        if (!response.ok || !payload) {
          const message =
            payload?.error?.message ??
            (response.status === 429
              ? "Too many requests right now. Please wait a moment and try again."
              : "Unable to check media availability right now. Please try again.");
          setErrorMessage(message);
          setState("error");
          return "error";
        }

        if (!payload.ok || !payload.data) {
          setErrorMessage(
            payload.error?.message ?? "Unable to resolve this Instagram link."
          );
          setState("error");
          return "error";
        }

        const data = payload.data;
        setResult(data);

        if (data.availability === "available" && data.options.length > 0) {
          setState("success");
          return "success";
        }

        if (data.availability === "expired") {
          setState("expired");
          return "expired";
        }

        if (data.availability === "unsupported" || data.availability === "unavailable") {
          setState("unsupported");
          return "unsupported";
        }

        setErrorMessage(data.message || "Unexpected media resolution state.");
        setState("error");
        return "error";
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setErrorMessage("Request timed out while checking availability. Please try again.");
          setState("error");
          return "error";
        }
        setErrorMessage("Network error while contacting InstaFlow. Check your connection and retry.");
        setState("error");
        return "error";
      } finally {
        window.clearTimeout(timeoutId);
      }
    },
    [urlInput]
  );

  const startDownload = React.useCallback(async (option: DownloadOption) => {
    if (option.expiresAt) {
      const expiresAtMs = Date.parse(option.expiresAt);
      if (Number.isFinite(expiresAtMs) && Date.now() >= expiresAtMs) {
        setState("expired");
        return { ok: false as const, state: "expired" as const, message: "Download link expired. Refresh availability to get a new link." };
      }
    }

    downloadAbortRef.current?.abort();
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    setErrorMessage(null);
    setState("downloading");
    setProgress({
      optionId: option.id,
      filename: option.filename,
      loadedBytes: 0,
      totalBytes: option.fileSizeBytes ?? null,
      percent: option.fileSizeBytes ? 0 : null,
    });

    try {
      const downloadUrl = `/api/download?token=${encodeURIComponent(option.downloadToken)}`;
      const response = await fetch(downloadUrl, {
        method: "GET",
        signal: controller.signal,
      });

      if (!response.ok) {
        let serverMsg = "Download failed. Please refresh availability and try again.";
        try {
          const errJson = (await response.json()) as { error?: { message?: string } };
          if (errJson?.error?.message) {
            serverMsg = errJson.error.message;
          }
        } catch {
          // Non-JSON error response
        }

        if (response.status === 410) {
          setState("expired");
          return { ok: false as const, state: "expired" as const, message: serverMsg };
        }

        setErrorMessage(serverMsg);
        setState("error");
        return { ok: false as const, state: "error" as const, message: serverMsg };
      }

      const contentLengthHeader = response.headers.get("Content-Length");
      const parsedLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : NaN;
      const totalBytes =
        Number.isFinite(parsedLength) && parsedLength > 0
          ? parsedLength
          : option.fileSizeBytes ?? null;

      const reader = response.body?.getReader();
      const chunks: BlobPart[] = [];
      let loadedBytes = 0;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loadedBytes += value.byteLength;
            const percent =
              totalBytes && totalBytes > 0
                ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100))
                : null;
            setProgress({
              optionId: option.id,
              filename: option.filename,
              loadedBytes,
              totalBytes,
              percent,
            });
          }
        }
      } else {
        const buffer = await response.arrayBuffer();
        chunks.push(buffer);
        loadedBytes = buffer.byteLength;
      }

      const resolvedType = response.headers.get("Content-Type") || option.contentType;
      const blob = new Blob(chunks, { type: resolvedType });
      const objectUrl = URL.createObjectURL(blob);

      try {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = option.filename;
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      }

      setProgress({
        optionId: option.id,
        filename: option.filename,
        loadedBytes,
        totalBytes: loadedBytes || totalBytes,
        percent: 100,
      });
      setState("completed");
      return { ok: true as const, state: "completed" as const, message: `Downloaded ${option.filename}` };
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setProgress(INITIAL_PROGRESS);
        setState(result && result.options.length > 0 ? "success" : "idle");
        return { ok: false as const, state: "cancelled" as const, message: "Download cancelled." };
      }
      const message = "The file transfer was interrupted. Please try downloading again.";
      setErrorMessage(message);
      setState("error");
      return { ok: false as const, state: "error" as const, message };
    }
  }, [result]);

  const cancelDownload = React.useCallback(() => {
    downloadAbortRef.current?.abort();
  }, []);

  return {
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
  };
}
