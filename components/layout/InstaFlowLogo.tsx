import * as React from "react";
import { cn } from "@/lib/utils";

export interface InstaFlowLogoProps {
  className?: string;
  size?: "sm" | "md";
}

export function InstaFlowLogo({ className, size = "md" }: InstaFlowLogoProps) {
  const iconSize = size === "sm" ? "h-8 w-8 rounded-xl" : "h-9 w-9 rounded-xl";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative inline-flex items-center justify-center overflow-hidden shadow-[0_6px_20px_-4px_rgba(225,48,108,0.5)]",
          "border border-white/25",
          iconSize
        )}
        style={{
          background:
            "linear-gradient(135deg, #C13584 0%, #E1306C 42%, #F77737 78%, #FCAF45 100%)",
        }}
        aria-hidden="true"
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/35 to-transparent" />
        <svg
          viewBox="0 0 24 24"
          className="relative z-10 h-4.5 w-4.5 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 4.5v10.5" />
          <path d="m7.5 11.5 4.5 4.5 4.5-4.5" />
          <path d="M5.5 19h13" />
        </svg>
      </span>
      <span className={cn("font-semibold tracking-tight leading-none", textSize)}>
        <span className="text-white">Insta</span>
        <span className="brand-gradient-text">Flow</span>
      </span>
    </span>
  );
}
