"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassIconButton } from "./glass-button";

export const GlassDialog = DialogPrimitive.Root;
export const GlassDialogTrigger = DialogPrimitive.Trigger;
export const GlassDialogPortal = DialogPrimitive.Portal;
export const GlassDialogClose = DialogPrimitive.Close;

export const GlassDialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/75 backdrop-blur-md transition-opacity duration-200",
      className
    )}
    {...props}
  />
));
GlassDialogOverlay.displayName = "GlassDialogOverlay";

export const GlassDialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <GlassDialogPortal>
    <GlassDialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2",
        "liquid-glass-card rounded-3xl p-6 text-white shadow-2xl focus:outline-none",
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close asChild>
        <GlassIconButton
          size="sm"
          aria-label="Close dialog"
          className="absolute right-4 top-4"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </GlassIconButton>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </GlassDialogPortal>
));
GlassDialogContent.displayName = "GlassDialogContent";

export const GlassDialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-left pr-8", className)} {...props} />
);

export const GlassDialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold leading-none tracking-tight text-white", className)}
    {...props}
  />
));
GlassDialogTitle.displayName = "GlassDialogTitle";

export const GlassDialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-[#A5A5AD]", className)}
    {...props}
  />
));
GlassDialogDescription.displayName = "GlassDialogDescription";
