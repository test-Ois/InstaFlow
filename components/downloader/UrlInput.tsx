"use client";

import * as React from "react";
import { ClipboardPaste, Download, Link2, X } from "lucide-react";
import { InstagramMark } from "@/components/ui/instagram-mark";
import { GlassIconButton, GlassPrimaryButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";

export interface UrlInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onPaste: () => void;
  onClear: () => void;
  isBusy: boolean;
  isReadingClipboard: boolean;
  loadingLabel?: string;
  validationError: string | null;
}

export function UrlInput({
  value,
  onChange,
  onSubmit,
  onPaste,
  onClear,
  isBusy,
  isReadingClipboard,
  loadingLabel,
  validationError,
}: UrlInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
      <div className="flex flex-col items-center gap-2.5 text-center sm:flex-row sm:gap-3.5 sm:text-left">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)]"
          aria-hidden="true"
        >
          <InstagramMark className="h-5 w-5 text-[#F77737]" />
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Paste Instagram link
          </h2>
          <p className="text-sm text-[#A5A5AD]">
            Public posts and Reels supported when available
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="min-w-0 flex-1">
          <GlassInput
            ref={inputRef}
            id="instagram-url-input"
            name="instagramUrl"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://www.instagram.com/reel/..."
            aria-label="Instagram media URL"
            aria-describedby="instagram-url-feedback"
            hasError={Boolean(validationError)}
            disabled={isBusy}
            leftSlot={<Link2 className="h-4.5 w-4.5 text-[#A5A5AD]" aria-hidden="true" />}
            rightSlot={
              <>
                {value.length > 0 && !isBusy && (
                  <GlassIconButton
                    size="sm"
                    onClick={() => {
                      onClear();
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear link"
                    title="Clear"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </GlassIconButton>
                )}
                <GlassIconButton
                  size="sm"
                  onClick={onPaste}
                  disabled={isBusy || isReadingClipboard}
                  aria-label="Paste from clipboard"
                  title="Paste"
                >
                  <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
                </GlassIconButton>
              </>
            }
          />
        </div>

        <GlassPrimaryButton
          type="submit"
          size="lg"
          isLoading={isBusy}
          loadingText={loadingLabel ?? "Checking link"}
          className="w-full shrink-0 sm:w-auto sm:min-w-[170px]"
        >
          <Download className="h-4.5 w-4.5" aria-hidden="true" />
          <span>Check link</span>
        </GlassPrimaryButton>
      </div>

      <div id="instagram-url-feedback" aria-live="polite" className="min-h-[18px]">
        {validationError ? (
          <p role="alert" className="text-xs font-medium text-rose-300 sm:text-sm">
            {validationError}
          </p>
        ) : (
          <p className="text-xs text-[#71717A]">
            Paste a public Instagram post or Reel link. Availability depends on Instagram access and media permissions.
          </p>
        )}
      </div>
    </form>
  );
}
