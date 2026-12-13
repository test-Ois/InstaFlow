import Link from "next/link";
import { Mail } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassSpecularHighlight, glassButtonVariants } from "@/components/ui/glass-button";
import { InstaFlowLogo } from "./InstaFlowLogo";

export function Footer() {
  const year = new Date().getFullYear();
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();

  return (
    <footer className="relative z-10 mx-auto mt-20 w-full max-w-6xl px-4 pb-10 sm:px-6">
      <div className="liquid-glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-3">
            <Link
              href="/"
              aria-label="InstaFlow home"
              className="glass-focus-ring inline-flex rounded-xl"
            >
              <InstaFlowLogo size="sm" />
            </Link>
            <p className="text-sm leading-relaxed text-[#A5A5AD]">
              Paste. Process. Download. A fast, minimal, and privacy-conscious interface
              for validating Instagram media links and accessing permitted downloads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}
            >
              <GlassSpecularHighlight />
              <span className="relative z-10">Home</span>
            </Link>
            <Link
              href="/privacy"
              className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}
            >
              <GlassSpecularHighlight />
              <span className="relative z-10">Privacy Policy</span>
            </Link>
            <Link
              href="/terms"
              className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}
            >
              <GlassSpecularHighlight />
              <span className="relative z-10">Terms of Service</span>
            </Link>
            {supportEmail && (
              <a
                href={`mailto:${supportEmail}`}
                className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}
              >
                <GlassSpecularHighlight />
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#F77737]" aria-hidden="true" />
                  <span>Contact Support</span>
                </span>
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#71717A] sm:flex-row sm:items-center sm:justify-between">
          <p>
            InstaFlow is an independent project and is not affiliated with, endorsed by,
            or connected to Instagram or Meta Platforms, Inc.
          </p>
          <p className="shrink-0 text-[#A5A5AD]">&copy; {year} InstaFlow. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
