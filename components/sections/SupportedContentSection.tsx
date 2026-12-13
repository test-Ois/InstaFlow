"use client";

import * as React from "react";
import { Clapperboard, Film, Image as ImageIcon, Info, LockKeyhole } from "lucide-react";
import {
  GlassCard,
  GlassCardContent,
  GlassCardDescription,
  GlassCardHeader,
  GlassCardTitle,
} from "@/components/ui/glass-card";
import { GlassPillButton } from "@/components/ui/glass-button";
import {
  GlassDialog,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogHeader,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "@/components/ui/glass-dialog";

const CONTENT_CATEGORIES = [
  {
    icon: Clapperboard,
    title: "Reels",
    pattern: "instagram.com/reel/{id}",
    badge: "Authorized Only",
    description:
      "Public Reels resolved when authorized API access is configured, creator downloads are enabled, and audio is unrestricted.",
  },
  {
    icon: ImageIcon,
    title: "Public Posts",
    pattern: "instagram.com/p/{id}",
    badge: "Single & Carousel",
    description:
      "Public single-image and carousel posts accessible through official Instagram Professional Graph or authorized partner endpoints.",
  },
  {
    icon: Film,
    title: "Video Posts",
    pattern: "instagram.com/tv/{id}",
    badge: "Permitted Media",
    description:
      "Legacy and standard video post URLs validated and checked against authorized media providers.",
  },
  {
    icon: LockKeyhole,
    title: "Not Supported",
    pattern: "Private, Stories & Restricted Audio",
    badge: "Policy Enforced",
    description:
      "Private accounts, ephemeral Stories, Reels with downloads disabled, and licensed audio tracks omitted by Meta are never bypassed.",
  },
] as const;

export function SupportedContentSection() {
  return (
    <section
      id="supported-content"
      aria-labelledby="supported-content-heading"
      className="mx-auto mt-20 w-full max-w-6xl px-4 sm:px-6"
    >
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F77737]">
            Supported Media Scope
          </p>
          <h2
            id="supported-content-heading"
            className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            Built around official eligibility
          </h2>
          <p className="text-sm sm:text-base text-[#A5A5AD]">
            InstaFlow validates link structures strictly and only offers downloads when an
            authorized provider permits access to the underlying file.
          </p>
        </div>

        <GlassDialog>
          <GlassDialogTrigger asChild>
            <GlassPillButton size="sm">
              <Info className="h-3.5 w-3.5 text-[#FCAF45]" aria-hidden="true" />
              <span>Platform &amp; API Rules</span>
            </GlassPillButton>
          </GlassDialogTrigger>
          <GlassDialogContent>
            <GlassDialogHeader>
              <GlassDialogTitle>Official Instagram Media Eligibility</GlassDialogTitle>
              <GlassDialogDescription>
                How InstaFlow determines whether a link can be downloaded.
              </GlassDialogDescription>
            </GlassDialogHeader>
            <div className="mt-4 space-y-3 text-sm text-[#E4E4E7]/90 leading-relaxed">
              <p>
                Meta does not provide an unauthenticated public API to download arbitrary
                Instagram videos or Reels.
              </p>
              <ul className="list-disc space-y-2 pl-5 text-[#A5A5AD]">
                <li>
                  <strong className="text-white">Instagram Graph API:</strong> Returns{" "}
                  <code className="text-white">media_url</code> for authorized Business or Creator
                  accounts and permitted media unless copyrighted/licensed audio or disabled Reel
                  downloads apply.
                </li>
                <li>
                  <strong className="text-white">Meta oEmbed Read:</strong> Only authorizes embed
                  viewing and never grants file download rights.
                </li>
                <li>
                  <strong className="text-white">Honest Unavailable State:</strong> Whenever a
                  link lacks an authorized media URL, InstaFlow reports an unavailable state instead
                  of scraping or bypassing access controls.
                </li>
              </ul>
            </div>
          </GlassDialogContent>
        </GlassDialog>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CONTENT_CATEGORIES.map((item) => {
          const Icon = item.icon;
          const isExcluded = item.title === "Not Supported";

          return (
            <GlassCard key={item.title} interactive className="flex flex-col">
              <GlassCardHeader className="pb-3">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className={
                      isExcluded
                        ? "flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10"
                        : "flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.07]"
                    }
                  >
                    <Icon
                      className={
                        isExcluded ? "h-5 w-5 text-rose-400" : "h-5 w-5 text-[#F77737]"
                      }
                      aria-hidden="true"
                    />
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#A5A5AD]">
                    {item.badge}
                  </span>
                </div>
                <GlassCardTitle>{item.title}</GlassCardTitle>
                <p className="font-mono text-[11px] text-[#71717A]">{item.pattern}</p>
              </GlassCardHeader>
              <GlassCardContent className="pt-0">
                <GlassCardDescription>{item.description}</GlassCardDescription>
              </GlassCardContent>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
