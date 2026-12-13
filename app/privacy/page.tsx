import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassSpecularHighlight, glassButtonVariants } from "@/components/ui/glass-button";
import { GlassCard, GlassCardContent, GlassCardHeader, GlassCardTitle } from "@/components/ui/glass-card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "InstaFlow Privacy Policy — Learn how InstaFlow processes Instagram URLs without databases, accounts, or permanent media storage.",
};

export default function PrivacyPage() {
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
            <Shield className="h-5 w-5 text-[#F77737]" aria-hidden="true" />
          </div>
          <GlassCardTitle className="text-2xl sm:text-3xl">Privacy Policy</GlassCardTitle>
          <p className="text-sm text-[#71717A]">Effective date: December 2026</p>
        </GlassCardHeader>

        <GlassCardContent className="space-y-6 text-sm sm:text-base leading-relaxed text-[#A5A5AD]">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">1. Zero Accounts &amp; Zero Database</h2>
            <p>
              InstaFlow does not offer user registration, login accounts, or personal dashboards.
              We do not maintain a database of user profiles, download histories, or submitted links.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">2. How Submitted URLs Are Handled</h2>
            <p>
              When you submit an Instagram URL, InstaFlow validates the domain and path strictly,
              normalizes the link (removing tracking parameters such as <code className="text-white">igsh</code>),
              and queries configured authorized providers in real time. Submitted URLs are not
              permanently stored or logged by the application.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">3. No Permanent Media Storage</h2>
            <p>
              InstaFlow does not archive photos or videos on its servers. Permitted downloads are
              streamed directly through bounded memory-safe pipelines to your browser and are
              never retained after the request completes or aborts.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">4. No Instagram Credentials or Cookies</h2>
            <p>
              InstaFlow never requests, collects, or stores your Instagram username, password, or
              browser session cookies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">5. Abuse Prevention &amp; Rate Limiting</h2>
            <p>
              To protect availability and prevent abuse, InstaFlow applies short-lived in-memory
              rate-limiting and concurrency counters per request window. These counters exist only
              in ephemeral process memory and expire automatically.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-white">6. Local Preferences</h2>
            <p>
              If you switch the visual appearance mode between Sunset Glow and Pure Obsidian, your
              browser stores that preference locally in <code className="text-white">localStorage</code>.
              No advertising or tracking cookies are set.
            </p>
          </section>
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
