import { Copy, Download, Link2 } from "lucide-react";
import {
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
} from "@/components/ui/glass-card";

const STEPS = [
  {
    number: "01",
    title: "Copy Link",
    description: "Copy the eligible Instagram media link.",
    detail:
      "Open the public post, Reel, or video in Instagram and copy its canonical share URL.",
    icon: Copy,
  },
  {
    number: "02",
    title: "Paste Link",
    description: "Paste it into InstaFlow and check availability.",
    detail:
      "InstaFlow validates the Instagram domain, normalizes the link, and queries authorized providers.",
    icon: Link2,
  },
  {
    number: "03",
    title: "Download",
    description: "Preview available media and download the permitted file.",
    detail:
      "Inspect the verified preview and stream the permitted file straight to your device without server storage.",
    icon: Download,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mx-auto mt-20 w-full max-w-6xl scroll-mt-24 px-4 sm:px-6"
    >
      <div className="mb-8 space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E1306C]">
          How It Works
        </p>
        <h2
          id="how-it-works-heading"
          className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Paste. Process. Download.
        </h2>
        <p className="mx-auto max-w-xl text-sm sm:text-base text-[#A5A5AD]">
          Three transparent steps with zero sign-ups, zero tracking dashboards, and honest status
          reporting.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <GlassCard key={step.number} interactive ambientHighlight>
              <GlassCardHeader>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-2xl font-bold tracking-tight brand-gradient-text">
                    {step.number}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07]">
                    <Icon className="h-4.5 w-4.5 text-white" aria-hidden="true" />
                  </span>
                </div>
                <GlassCardTitle>
                  {step.number} — {step.title}
                </GlassCardTitle>
                <p className="text-sm font-medium text-[#E4E4E7] pt-1">{step.description}</p>
              </GlassCardHeader>
              <GlassCardContent>
                <GlassCardDescription>{step.detail}</GlassCardDescription>
              </GlassCardContent>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
