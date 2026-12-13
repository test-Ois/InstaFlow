import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const glassButtonVariants = cva(
  [
    "group relative inline-flex items-center justify-center gap-2 overflow-hidden",
    "font-medium tracking-[-0.01em] select-none whitespace-nowrap",
    "transition-all duration-200 ease-out",
    "active:scale-[0.98] active:translate-y-0",
    "disabled:pointer-events-none disabled:opacity-50",
    "glass-focus-ring motion-reduce:transform-none motion-reduce:transition-none",
    "cursor-pointer",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "liquid-glass-primary text-white font-semibold rounded-2xl hover:-translate-y-0.5 shadow-lg",
        secondary:
          "liquid-glass-secondary text-white rounded-2xl hover:-translate-y-0.5",
        icon:
          "liquid-glass-secondary text-[#A5A5AD] hover:text-white rounded-xl hover:-translate-y-0.5 shrink-0",
        pill:
          "liquid-glass-secondary text-[#E4E4E7] hover:text-white rounded-full hover:-translate-y-0.5",
        danger:
          "liquid-glass-danger text-rose-100 hover:text-white rounded-2xl hover:-translate-y-0.5",
      },
      size: {
        sm: "h-9 px-3.5 text-xs",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-6 text-base",
        icon: "h-10 w-10 p-0",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  }
);

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  isLoading?: boolean;
  loadingText?: string;
}

export const GlassSpecularHighlight = () => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-[inherit] bg-gradient-to-b from-white/[0.16] to-transparent opacity-80 transition-opacity duration-200 group-hover:opacity-100"
  />
);

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      loadingText,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const resolvedSize = variant === "icon" && !size ? "icon" : size;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(glassButtonVariants({ variant, size: resolvedSize }), className)}
        {...props}
      >
        <GlassSpecularHighlight />
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              {loadingText ? <span>{loadingText}</span> : children}
            </>
          ) : (
            children
          )}
        </span>
      </button>
    );
  }
);
GlassButton.displayName = "GlassButton";

export const GlassPrimaryButton = React.forwardRef<
  HTMLButtonElement,
  Omit<GlassButtonProps, "variant">
>(({ className, ...props }, ref) => (
  <GlassButton ref={ref} variant="primary" className={className} {...props} />
));
GlassPrimaryButton.displayName = "GlassPrimaryButton";

export const GlassSecondaryButton = React.forwardRef<
  HTMLButtonElement,
  Omit<GlassButtonProps, "variant">
>(({ className, ...props }, ref) => (
  <GlassButton ref={ref} variant="secondary" className={className} {...props} />
));
GlassSecondaryButton.displayName = "GlassSecondaryButton";

export const GlassIconButton = React.forwardRef<
  HTMLButtonElement,
  Omit<GlassButtonProps, "variant" | "size"> & { size?: "sm" | "icon" | "md" }
>(({ className, size = "icon", ...props }, ref) => (
  <GlassButton
    ref={ref}
    variant="icon"
    size={size === "sm" ? "sm" : size === "md" ? "md" : "icon"}
    className={cn(size === "sm" && "h-8 w-8 p-0", className)}
    {...props}
  />
));
GlassIconButton.displayName = "GlassIconButton";

export const GlassPillButton = React.forwardRef<
  HTMLButtonElement,
  Omit<GlassButtonProps, "variant"> & { active?: boolean }
>(({ className, active = false, ...props }, ref) => (
  <GlassButton
    ref={ref}
    variant="pill"
    className={cn(
      active &&
        "border-[#E1306C]/60 bg-white/[0.12] text-white shadow-[0_0_24px_-6px_rgba(225,48,108,0.45)]",
      className
    )}
    {...props}
  />
));
GlassPillButton.displayName = "GlassPillButton";

export const GlassDangerButton = React.forwardRef<
  HTMLButtonElement,
  Omit<GlassButtonProps, "variant">
>(({ className, ...props }, ref) => (
  <GlassButton ref={ref} variant="danger" className={className} {...props} />
));
GlassDangerButton.displayName = "GlassDangerButton";

export interface GlassLinkButtonProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>,
    VariantProps<typeof glassButtonVariants> {
  active?: boolean;
}

export const GlassLinkButton = React.forwardRef<HTMLAnchorElement, GlassLinkButtonProps>(
  ({ className, variant = "pill", size = "sm", active = false, children, ...props }, ref) => {
    return (
      <a
        ref={ref}
        className={cn(
          glassButtonVariants({ variant, size }),
          active &&
            "border-[#E1306C]/60 bg-white/[0.12] text-white shadow-[0_0_24px_-6px_rgba(225,48,108,0.45)]",
          className
        )}
        {...props}
      >
        <GlassSpecularHighlight />
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
      </a>
    );
  }
);
GlassLinkButton.displayName = "GlassLinkButton";
