import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassSpecularHighlight, glassButtonVariants } from "@/components/ui/glass-button";
import { GlassCard, GlassCardContent, GlassCardHeader, GlassCardTitle } from "@/components/ui/glass-card";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "InstaFlow Terms of Service — Authorized usage, intellectual property respect, and platform limitations.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-6">
        <Link href="/" className={cn(glassButtonVariants({ variant: "pill", size: "sm" }))}>
          <GlassSpecularHighlight />
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to InstaFlow</span>
          </span>
        </Link>
      </div>

      <GlassCard ambientHighlight>
        <GlassCardHeader className="space-y-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07]">
            <FileText className="h-5 w-5 text-[#F77737]" aria-hidden="true" />
          </div>
          <GlassCardTitle className="text-2xl sm:text-3xl">Terms of Service</GlassCardTitle>
          <p className="text-sm text-[#71717A]">Effective date: December 2026</p>
        </GlassCardHeader>

        <GlassCardContent className="space-y-6 text-sm sm:text-base leading-relaxed text-[#A5A5AD]">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">1. Authorized &amp; Lawful Use</h2>
            <p>
              InstaFlow is provided strictly for checking and downloading Instagram media that you
              own or are explicitly authorized to access and save. You are solely responsible for
              ensuring your use complies with copyright law and applicable platform terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">2. Respect for Platform Protections</h2>
            <p>
              InstaFlow does not bypass authentication, access private accounts, circumvent DRM or
              technical restrictions, or override creator download settings. Content unavailable
              through authorized platform endpoints cannot be downloaded.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">3. Fair Usage Limits</h2>
            <p>
              Automated scraping, bulk harvesting, or attempts to abuse the service with invalid
              domains, oversized payloads, or excessive concurrent requests are prohibited and
              actively rate-limited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">4. No Affiliation</h2>
            <p>
              InstaFlow is an independent software project and is not affiliated with, sponsored
              by, or endorsed by Instagram or Meta Platforms, Inc. All third-party trademarks belong
              to their respective owners.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">5. Service Availability &amp; Warranty</h2>
            <p>
              InstaFlow is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability,
              browser compatibility across all devices, or continued access to external media
              endpoints, which are subject to upstream platform rules and bandwidth constraints.
            </p>
          </section>
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
