import * as React from "react";
import { InstagramMark } from "@/components/ui/instagram-mark";
import { cn } from "@/lib/utils";

export interface InstaFlowLogoProps {
  className?: string;
  size?: "sm" | "md";
}

export function InstaFlowLogo({ className, size = "md" }: InstaFlowLogoProps) {
  const iconSize = size === "sm" ? "h-8 w-8 rounded-xl" : "h-9 w-9 rounded-xl";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center border border-white/25 shadow-[0_6px_20px_-4px_rgba(225,48,108,0.4)]",
          iconSize
        )}
        style={{
          background:
            "linear-gradient(135deg, #C13584 0%, #E1306C 42%, #F77737 78%, #FCAF45 100%)",
        }}
        aria-hidden="true"
      >
        <InstagramMark className="relative z-10 h-[19px] w-[19px] text-white" />
      </span>
      <span className={cn("font-semibold leading-none tracking-tight", textSize)}>
        <span className="text-white">Insta</span>
        <span className="brand-gradient-text">Flow</span>
      </span>
    </span>
  );
}
