"use client";

import * as React from "react";
import { ClipboardPaste, Download, Link2, X } from "lucide-react";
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

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
      <div className="flex flex-col items-center text-center space-y-2.5 sm:flex-row sm:items-center sm:text-left sm:gap-3.5 sm:space-y-0">
        <div
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.08] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)]"
          aria-hidden="true"
        >
          <span
            className="absolute inset-0 rounded-2xl opacity-25"
            style={{
              background:
                "linear-gradient(135deg, #C13584 0%, #E1306C 40%, #F77737 75%, #FCAF45 100%)",
            }}
          />
          <svg
            viewBox="0 0 24 24"
            className="relative z-10 h-5 w-5 text-[#F77737]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="18" height="18" x="3" y="3" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Instagram Downloader
          </h2>
          <p className="text-sm text-[#A5A5AD]">
            Paste an Instagram post, Reel, or video link to check authorized download availability.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex-1 min-w-0">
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
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste your Instagram link here..."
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
                  title="Paste link"
                >
                  <ClipboardPaste className="h-4 w-4 text-[#F77737]" aria-hidden="true" />
                </GlassIconButton>
              </>
            }
          />
        </div>

        <GlassPrimaryButton
          type="submit"
          size="lg"
          isLoading={isBusy}
          loadingText={loadingLabel ?? "Processing..."}
          className="w-full sm:w-auto sm:min-w-[205px] shrink-0"
        >
          <Download className="h-4.5 w-4.5" aria-hidden="true" />
          <span>Get Download Options</span>
        </GlassPrimaryButton>
      </div>

      <div id="instagram-url-feedback" aria-live="polite" className="min-h-[20px]">
        {validationError ? (
          <p role="alert" className="text-xs sm:text-sm text-rose-300 font-medium">
            {validationError}
          </p>
        ) : (
          <p className="text-xs text-[#71717A]">
            Supports canonical <code className="text-[#A5A5AD]">instagram.com/p/...</code>,{" "}
            <code className="text-[#A5A5AD]">/reel/...</code>, and{" "}
            <code className="text-[#A5A5AD]">/tv/...</code> links.
          </p>
        )}
      </div>
    </form>
  );
}
