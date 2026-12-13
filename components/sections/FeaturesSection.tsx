import {
  BadgeDollarSign,
  LayoutPanelTop,
  ServerOff,
  ShieldCheck,
  Smartphone,
  UserX,
} from "lucide-react";
import {
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
} from "@/components/ui/glass-card";

const FEATURES = [
  {
    icon: UserX,
    title: "No Login Required",
    description:
      "Access the full tool immediately without registering an account or linking personal Instagram credentials.",
  },
  {
    icon: BadgeDollarSign,
    title: "Free to Use",
    description:
      "No paywalls, trial gates, or subscriptions. Check media eligibility and download permitted files freely.",
  },
  {
    icon: LayoutPanelTop,
    title: "Simple Interface",
    description:
      "Focused paste-process-download layout free of deceptive buttons, pop-ups, or visual clutter.",
  },
  {
    icon: Smartphone,
    title: "Mobile Friendly",
    description:
      "Designed mobile-first with touch-friendly Liquid Glass controls from 320px phones up to wide desktops.",
  },
  {
    icon: ServerOff,
    title: "No Permanent Media Storage",
    description:
      "Permitted downloads stream directly through bounded server pipelines with zero long-term media archival.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy Conscious",
    description:
      "No database, no user history tracking, strict SSRF protection, and signed short-lived download tickets.",
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:px-6"
    >
      <div className="mb-8 space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FCAF45]">
          Why InstaFlow
        </p>
        <h2
          id="features-heading"
          className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Engineered for clarity and trust
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <GlassCard key={feature.title} interactive>
              <GlassCardHeader className="pb-2">
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07]">
                  <Icon className="h-5 w-5 text-[#F77737]" aria-hidden="true" />
                </div>
                <GlassCardTitle>{feature.title}</GlassCardTitle>
              </GlassCardHeader>
              <GlassCardContent>
                <GlassCardDescription>{feature.description}</GlassCardDescription>
              </GlassCardContent>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
