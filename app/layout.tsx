import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      // Use the production origin if the configured URL is invalid
    }
  }
  return new URL("https://instaflow-pi-woad.vercel.app");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "InstaFlow | Instagram Downloader",
    template: "%s | InstaFlow",
  },
  description: "Download supported Instagram Reels and posts with a link",
  applicationName: "InstaFlow",
  keywords: [
    "InstaFlow",
    "Instagram downloader",
    "Instagram Reels downloader",
    "Instagram video downloader",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
  },
  openGraph: {
    type: "website",
    title: "InstaFlow | Instagram Downloader",
    description: "Download supported Instagram Reels and posts with a link",
    siteName: "InstaFlow",
    images: [
      {
        url: "/images/instaflow-og.svg",
        width: 1200,
        height: 630,
        alt: "InstaFlow Instagram Downloader",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "InstaFlow | Instagram Downloader",
    description: "Download supported Instagram Reels and posts with a link",
    images: ["/images/instaflow-og.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0B0E",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#0B0B0E] text-white antialiased selection:bg-[#E1306C]/35 selection:text-white">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:border focus:border-white/25 focus:bg-[#17171C] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>

        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-opacity duration-500"
          style={{ opacity: "var(--ambient-opacity)" }}
        >
          <div
            className="absolute -top-40 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full blur-[140px]"
            style={{
              background:
                "radial-gradient(circle at 40% 45%, rgba(225, 48, 108, 0.22), rgba(247, 119, 55, 0.14) 50%, transparent 74%)",
            }}
          />
          <div
            className="absolute top-36 -left-32 h-[360px] w-[360px] rounded-full blur-[130px]"
            style={{
              background:
                "radial-gradient(circle, rgba(193, 53, 132, 0.14) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute top-48 -right-32 h-[380px] w-[380px] rounded-full blur-[130px]"
            style={{
              background:
                "radial-gradient(circle, rgba(252, 175, 69, 0.13) 0%, transparent 70%)",
            }}
          />
        </div>

        <ToastProvider>
          <div className="relative z-10 flex min-h-screen flex-col">
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
