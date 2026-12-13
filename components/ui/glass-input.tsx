"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  hasError?: boolean;
  containerClassName?: string;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  (
    {
      className,
      containerClassName,
      leftSlot,
      rightSlot,
      hasError = false,
      type = "text",
      ...props
    },
    ref
  ) => {
    return (
      <div
        className={cn(
          "relative flex items-center w-full rounded-2xl transition-all duration-200",
          "bg-[#111116]/90 backdrop-blur-xl border",
          "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_8px_24px_-12px_rgba(0,0,0,0.6)]",
          hasError
            ? "border-rose-400/70 ring-4 ring-rose-500/15"
            : "border-white/[0.18] focus-within:border-[#E1306C]/70 focus-within:ring-4 focus-within:ring-[#E1306C]/15",
          containerClassName
        )}
      >
        {leftSlot && (
          <div className="flex items-center pl-3.5 text-[#A5A5AD] shrink-0">{leftSlot}</div>
        )}
        <input
          ref={ref}
          type={type}
          aria-invalid={hasError || undefined}
          className={cn(
            "w-full min-w-0 bg-transparent px-3.5 py-3.5 text-sm sm:text-base text-white placeholder:text-[#71717A]",
            "focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
            leftSlot && "pl-2.5",
            rightSlot && "pr-2",
            className
          )}
          {...props}
        />
        {rightSlot && (
          <div className="flex items-center gap-1.5 pr-2 shrink-0">{rightSlot}</div>
        )}
      </div>
    );
  }
);
GlassInput.displayName = "GlassInput";
