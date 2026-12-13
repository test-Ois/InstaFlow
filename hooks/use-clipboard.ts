"use client";

import * as React from "react";

export interface ClipboardReadResult {
  ok: boolean;
  text: string;
  error?: string;
}

/**
 * Safe browser clipboard helper with graceful fallback when permission is denied
 * or the Clipboard API is unavailable in the current context.
 */
export function useClipboard() {
  const [isReading, setIsReading] = React.useState(false);

  const readFromClipboard = React.useCallback(async (): Promise<ClipboardReadResult> => {
    if (typeof navigator === "undefined" || !navigator.clipboard?.readText) {
      return {
        ok: false,
        text: "",
        error: "Clipboard access is unavailable in this browser. Press Ctrl+V or Cmd+V to paste.",
      };
    }

    setIsReading(true);
    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (!trimmed) {
        return {
          ok: false,
          text: "",
          error: "Your clipboard is currently empty.",
        };
      }
      return { ok: true, text: trimmed };
    } catch {
      return {
        ok: false,
        text: "",
        error: "Clipboard permission was denied. Press Ctrl+V or Cmd+V inside the field.",
      };
    } finally {
      setIsReading(false);
    }
  }, []);

  return {
    isReading,
    readFromClipboard,
  };
}
