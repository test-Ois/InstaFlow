import * as React from "react";
import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
  ambientHighlight?: boolean;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, elevated = false, interactive = false, ambientHighlight = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "liquid-glass-card rounded-3xl transition-all duration-300 ease-out motion-reduce:transition-none",
          elevated && "bg-[#202027]/80 border-white/[0.22]",
          interactive &&
            "hover:border-white/[0.26] hover:-translate-y-0.5 hover:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.8)] motion-reduce:transform-none",
          className
        )}
        {...props}
      >
        {ambientHighlight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-px inset-x-10 h-px bg-gradient-to-r from-transparent via-[#F77737]/70 to-transparent"
          />
        )}
        {children}
      </div>
    );
  }
);
GlassCard.displayName = "GlassCard";

export const GlassCardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
));
GlassCardHeader.displayName = "GlassCardHeader";

export const GlassCardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-lg font-semibold tracking-tight text-white", className)}
    {...props}
  />
));
GlassCardTitle.displayName = "GlassCardTitle";

export const GlassCardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-[#A5A5AD] leading-relaxed", className)} {...props} />
));
GlassCardDescription.displayName = "GlassCardDescription";

export const GlassCardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
));
GlassCardContent.displayName = "GlassCardContent";

export const GlassCardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
));
GlassCardFooter.displayName = "GlassCardFooter";
