import { DownloaderForm } from "@/components/downloader/DownloaderForm";
import { FaqSection } from "@/components/sections/FaqSection";
import { FeaturesSection } from "@/components/sections/FeaturesSection";
import { HowItWorksSection } from "@/components/sections/HowItWorksSection";
import { SupportedContentSection } from "@/components/sections/SupportedContentSection";

export default function HomePage() {
  return (
    <div id="top" className="pb-6">
      <section
        aria-labelledby="hero-heading"
        className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16 lg:pt-20"
      >
        <div className="mx-auto max-w-3xl text-center space-y-5 mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-[#E4E4E7] backdrop-blur-xl shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
            <span className="h-1.5 w-1.5 rounded-full brand-gradient-bar" aria-hidden="true" />
            <span>Paste. Process. Download.</span>
          </div>

          <h1
            id="hero-heading"
            className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]"
          >
            Your videos.{" "}
            <span className="brand-gradient-text">Your flow.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base text-[#A5A5AD] sm:text-lg leading-relaxed">
            Download your favourite Instagram media with a simple link. Fast, easy, and
            hassle-free.
          </p>
        </div>

        <DownloaderForm />
      </section>

      <SupportedContentSection />
      <HowItWorksSection />
      <FeaturesSection />
      <FaqSection />
    </div>
  );
}
