import { DownloaderForm } from "@/components/downloader/DownloaderForm";

export default function HomePage() {
  return (
    <div id="top" className="pb-6">
      <section
        aria-labelledby="hero-heading"
        className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-24 lg:pt-28"
      >
        <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-10">
          <h1
            id="hero-heading"
            className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Instagram downloader
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#A5A5AD] sm:text-lg">
            Download supported Reels and posts with a link
          </p>
        </div>

        <DownloaderForm />
      </section>
    </div>
  );
}
