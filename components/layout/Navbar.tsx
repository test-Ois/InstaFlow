"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Sparkles, Contrast, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  GlassIconButton,
  GlassPillButton,
  GlassSpecularHighlight,
  glassButtonVariants,
} from "@/components/ui/glass-button";
import { InstaFlowLogo } from "./InstaFlowLogo";

type AppearanceMode = "sunset-glow" | "pure-obsidian";

const NAV_LINKS = [
  { href: "/#top", label: "Home" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#faq", label: "FAQ" },
] as const;

const APPEARANCE_STORAGE_KEY = "instaflow-appearance";
const APPEARANCE_EVENT = "instaflow-appearance-change";

function subscribeAppearance(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(APPEARANCE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(APPEARANCE_EVENT, callback);
  };
}

function getAppearanceSnapshot(): AppearanceMode {
  try {
    const saved = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (saved === "pure-obsidian" || saved === "sunset-glow") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsers
  }
  return "sunset-glow";
}

function getAppearanceServerSnapshot(): AppearanceMode {
  return "sunset-glow";
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const appearance = React.useSyncExternalStore(
    subscribeAppearance,
    getAppearanceSnapshot,
    getAppearanceServerSnapshot
  );

  React.useEffect(() => {
    document.documentElement.setAttribute("data-appearance", appearance);
  }, [appearance]);

  const toggleAppearance = React.useCallback(() => {
    const next: AppearanceMode = appearance === "sunset-glow" ? "pure-obsidian" : "sunset-glow";
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, next);
      window.dispatchEvent(new Event(APPEARANCE_EVENT));
    } catch {
      document.documentElement.setAttribute("data-appearance", next);
    }
  }, [appearance]);

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-4 sm:top-4 sm:px-6">
      <nav
        aria-label="Primary navigation"
        className="liquid-glass-card rounded-2xl px-3.5 py-2.5 sm:px-5"
      >
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="InstaFlow home"
            className="glass-focus-ring rounded-xl px-1 py-1 transition-opacity hover:opacity-90"
            onClick={() => setMobileOpen(false)}
          >
            <InstaFlowLogo />
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}
              >
                <GlassSpecularHighlight />
                <span className="relative z-10">{item.label}</span>
              </Link>
            ))}

            <GlassPillButton
              size="sm"
              onClick={toggleAppearance}
              aria-label={
                appearance === "sunset-glow"
                  ? "Switch to Pure Obsidian low-glow mode"
                  : "Switch to Sunset Glow mode"
              }
              title={
                appearance === "sunset-glow"
                  ? "Ambient: Sunset Glow"
                  : "Ambient: Pure Obsidian"
              }
              className="ml-1"
            >
              {appearance === "sunset-glow" ? (
                <Sparkles className="h-3.5 w-3.5 text-[#FCAF45]" aria-hidden="true" />
              ) : (
                <Contrast className="h-3.5 w-3.5 text-[#A5A5AD]" aria-hidden="true" />
              )}
              <span>{appearance === "sunset-glow" ? "Sunset Glow" : "Pure Obsidian"}</span>
            </GlassPillButton>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <GlassIconButton
              size="icon"
              onClick={toggleAppearance}
              aria-label={
                appearance === "sunset-glow"
                  ? "Switch to Pure Obsidian low-glow mode"
                  : "Switch to Sunset Glow mode"
              }
            >
              {appearance === "sunset-glow" ? (
                <Sparkles className="h-4 w-4 text-[#FCAF45]" aria-hidden="true" />
              ) : (
                <Contrast className="h-4 w-4 text-[#A5A5AD]" aria-hidden="true" />
              )}
            </GlassIconButton>

            <GlassIconButton
              size="icon"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-menu"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </GlassIconButton>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-navigation-menu"
            className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3 md:hidden"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  glassButtonVariants({ variant: "secondary", size: "md" }),
                  "w-full justify-start"
                )}
              >
                <GlassSpecularHighlight />
                <span className="relative z-10">{item.label}</span>
              </Link>
            ))}
          </div>
        )}
      </nav>
    </header>
  );
}
