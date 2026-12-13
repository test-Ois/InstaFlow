"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassCard } from "@/components/ui/glass-card";

const FAQ_ITEMS = [
  {
    question: "Is InstaFlow free?",
    answer:
      "Yes. InstaFlow is completely free to use with no subscriptions, paid tiers, or advertisements.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. InstaFlow has no user registration, login system, or personal dashboard, and it never asks for your Instagram password or session cookies.",
  },
  {
    question: "Which Instagram links are supported?",
    answer:
      "InstaFlow accepts canonical Instagram post (/p/), Reel (/reel/ or /reels/), and video (/tv/) links from instagram.com or instagr.am. Whether a specific link can be downloaded depends on whether an authorized provider has access and whether the creator permits downloading.",
  },
  {
    question: "Why is a particular link unavailable?",
    answer:
      "Instagram restricts automated downloads for several legitimate reasons: the deployment may not have an authorized Meta Graph or partner provider configured for that account, the Reel owner may have disabled downloads, the video may include copyrighted or licensed audio omitted by Meta's API, or the post may be private or age-restricted.",
  },
  {
    question: "Does InstaFlow permanently store videos?",
    answer:
      "No. InstaFlow uses no database and keeps no permanent copies of resolved media files. When an authorized download is permitted, the file is streamed with bounded size and timeout limits and is never archived on disk.",
  },
  {
    question: "Can I download private Instagram content?",
    answer:
      "No. InstaFlow strictly respects privacy settings and platform access controls. Private accounts, private Stories, and restricted posts cannot be accessed or downloaded.",
  },
  {
    question: "Is it safe to use?",
    answer:
      "Yes. InstaFlow validates every URL against an explicit Instagram domain allowlist, blocks SSRF and internal network targets, verifies signed short-lived download tickets, enforces file-size caps, and serves clean security headers.",
  },
] as const;

export function FaqSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto mt-20 w-full max-w-4xl scroll-mt-24 px-4 sm:px-6"
    >
      <div className="mb-8 space-y-2 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E1306C]">
          Questions &amp; Answers
        </p>
        <h2
          id="faq-heading"
          className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        >
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          const panelId = `faq-panel-${idx}`;
          const buttonId = `faq-trigger-${idx}`;

          return (
            <GlassCard key={item.question} className="overflow-hidden rounded-2xl">
              <h3>
                <GlassButton
                  id={buttonId}
                  variant="secondary"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  className="h-auto w-full justify-between rounded-2xl border-0 bg-transparent px-5 py-4 text-left shadow-none hover:translate-y-0"
                >
                  <span className="text-sm sm:text-base font-medium text-white whitespace-normal pr-4">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4.5 w-4.5 shrink-0 text-[#A5A5AD] transition-transform duration-200 motion-reduce:transition-none",
                      isOpen && "rotate-180 text-[#F77737]"
                    )}
                    aria-hidden="true"
                  />
                </GlassButton>
              </h3>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="border-t border-white/10 px-5 py-4 text-sm leading-relaxed text-[#A5A5AD]"
                >
                  {item.answer}
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
