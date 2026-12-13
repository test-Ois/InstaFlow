import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassSpecularHighlight, glassButtonVariants } from "@/components/ui/glass-button";
import { GlassCard, GlassCardContent } from "@/components/ui/glass-card";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-16">
      <GlassCard ambientHighlight className="w-full text-center">
        <GlassCardContent className="space-y-5 p-8 sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.08]">
            <Compass className="h-6 w-6 text-[#F77737]" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E1306C]">
              404 — Page Not Found
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              This flow does not exist
            </h1>
            <p className="text-sm text-[#A5A5AD]">
              The page you requested could not be found. Return home to check an Instagram link.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/" className={cn(glassButtonVariants({ variant: "primary", size: "md" }))}>
              <GlassSpecularHighlight />
              <span className="relative z-10 inline-flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Home</span>
              </span>
            </Link>
          </div>
        </GlassCardContent>
      </GlassCard>
    </div>
  );
}
