# InstaFlow

**Your videos. Your flow.** — *Paste. Process. Download.*

InstaFlow is a fast, minimal, privacy-first Instagram media web application built with **Next.js App Router**, **TypeScript (strict mode)**, **Tailwind CSS**, and an **Obsidian + Instagram Sunset Liquid Glassmorphism** design system.

It validates Instagram URLs strictly, queries configured authorized Meta/Instagram or partner providers, previews verified media metadata, and streams permitted media downloads without databases, user accounts, or permanent file storage.

---

## Main Features

- **Zero Accounts, Zero Tracking:** No registration, login, subscriptions, ads, user dashboards, databases, or Redis.
- **Liquid Glassmorphism UI:** Unified reusable `GlassPrimaryButton`, `GlassSecondaryButton`, `GlassIconButton`, `GlassPillButton`, `GlassDangerButton`, `GlassCard`, `GlassInput`, `GlassDialog`, and animated toast system respecting `prefers-reduced-motion`.
- **10 Explicit Interface States:** Handles `idle`, `invalid_url`, `validating`, `processing`, `success`, `unsupported`, `expired`, `error`, `downloading`, and `completed` cleanly without infinite loading or false success states.
- **Modular Media Provider Architecture:** Pluggable `MediaProvider` interface supporting:
  - Official **Instagram Graph API** (`graph.instagram.com` / `graph.facebook.com`) for owned/authorized Professional (Business or Creator) media and optional Business Discovery.
  - Configured **Authorized Partner Endpoints** via strict HTTPS + Zod validation.
  - Official **Meta oEmbed Read** verification (strictly honoring Meta Platform Terms as embed-only without file extraction).
- **Honest Unavailable & Unsupported Handling:** Never fakes downloads, bypasses authentication, scrapes private profiles/Stories, or overrides disabled Reel downloads / licensed audio restrictions.
- **Hardened Security Controls:** Strict Instagram host allowlisting, DNS-backed SSRF protection across redirects, signed short-lived HMAC-SHA256 download tickets (no open proxy), streaming size limits, MIME checks, safe filename sanitization, and ephemeral in-memory rate/concurrency limits.

---

## Screenshots

Start the local server (`npm run dev` or `npm run start`) and inspect the live views at:

- **Homepage & Downloader (`/`):** Obsidian backdrop, subtle Instagram Sunset lighting, floating glass navbar, centered Liquid Glass downloader card, supported media scope, 3-step guide, features grid, FAQ accordion, and minimal footer.
- **Privacy Policy (`/privacy`):** Clear explanation of zero-database and zero-storage handling.
- **Terms of Service (`/terms`):** Authorized usage terms and Meta/Instagram platform boundaries.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Node.js Route Handlers)
- **UI & Styling:** React 19, TypeScript (strict), Tailwind CSS v4, Radix UI (`@radix-ui/react-dialog`), `class-variance-authority`, `clsx`, `tailwind-merge`
- **Icons & Motion:** `lucide-react`, `motion` (`motion/react`)
- **Validation & Testing:** `zod`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`

---

## Architecture Overview

```text
app/
  layout.tsx               # Root Obsidian stage, fonts, ambient lighting, ToastProvider, Navbar/Footer
  page.tsx                 # Hero, DownloaderForm, SupportedContent, HowItWorks, Features, FAQ
  privacy/page.tsx         # Privacy Policy
  terms/page.tsx           # Terms of Service
  not-found.tsx            # Liquid Glass 404 page
  api/
    resolve/route.ts       # POST: strict URL validation, rate limit, authorized MediaProvider chain
    download/route.ts      # GET: signed HMAC ticket verification, SSRF/redirect-checked streaming
components/
  layout/                  # InstaFlowLogo, Navbar, Footer
  downloader/              # DownloaderForm, UrlInput, DownloadResult, MediaPreview, DownloadOptions, DownloadProgress
  sections/                # SupportedContentSection, HowItWorksSection, FeaturesSection, FaqSection
  ui/                      # Reusable Liquid Glass button, card, input, dialog, and toast primitives
lib/
  validation/
    instagram-url.ts       # Canonical Instagram URL parser, normalizer, and domain allowlist
  media/
    types.ts               # Normalized target & provider contracts
    media-provider.ts      # Provider orchestration & signed DownloadOption generation
    instagram-provider.ts  # InstagramGraphApiProvider, AuthorizedPartnerProvider, MetaOEmbedProvider
    stream-download.ts     # Bounded O(chunk) upstream-to-client streaming with MIME & byte limits
    temp-storage.ts        # Automatic temporary processing directory cleanup helper
  security/
    url-safety.ts          # SSRF DNS IP checks, manual redirect validation, HMAC tickets, filename sanitizer
    rate-limit.ts          # Ephemeral in-memory sliding-window rate limiter & concurrency limiter
hooks/
  use-clipboard.ts         # Safe Clipboard API reader with manual paste fallback
  use-downloader.ts        # Full 10-state client state machine & streaming progress controller
types/
  downloader.ts            # Shared TypeScript interfaces
```

---

## Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/test-Ois/InstaFlow.git
cd InstaFlow

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for basic URL validation & unsupported UI)
cp .env.example .env.local

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

All environment variables are optional for booting the app, and secrets remain strictly server-side (`NEXT_PUBLIC_*` excluded):

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical base URL for metadata / OpenGraph | `https://instaflow.app` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Optional contact email rendered in footer when set | Unset (hidden) |
| `INSTAFLOW_DOWNLOAD_SECRET` | HMAC-SHA256 signing secret for `/api/download` tickets (recommended in production) | Derived/ephemeral fallback |
| `INSTAGRAM_GRAPH_ACCESS_TOKEN` | Official Instagram Graph / Business Login token for owned media | Unset |
| `INSTAGRAM_GRAPH_USER_ID` | Authorized IG User ID (`me` or numeric ID) | `me` |
| `INSTAGRAM_GRAPH_HOST` | `graph.instagram.com` or `graph.facebook.com` | `graph.instagram.com` |
| `INSTAGRAM_GRAPH_API_VERSION` | Meta Graph API version | `v22.0` |
| `INSTAGRAM_ENABLE_BUSINESS_DISCOVERY` | Enable `business_discovery` lookup when URL contains `@username` | `false` |
| `META_OEMBED_ACCESS_TOKEN` | Official Meta oEmbed Read token (embed-only compliance) | Unset |
| `META_APP_ID` / `META_APP_SECRET` | Alternative Meta App credentials for oEmbed Read | Unset |
| `INSTAFLOW_AUTHORIZED_PROVIDER_URL` | Optional HTTPS URL of an authorized partner media resolver | Unset |
| `INSTAFLOW_AUTHORIZED_PROVIDER_TOKEN` | Optional Bearer token for partner resolver | Unset |
| `INSTAFLOW_EXTRA_MEDIA_HOSTS` | Comma-separated additional allowed CDN host suffixes | Unset |
| `INSTAFLOW_MAX_DOWNLOAD_BYTES` | Maximum download transfer cap in bytes | `52428800` (50 MB) |
| `INSTAFLOW_RESOLVE_RATE_LIMIT` | Max `/api/resolve` requests per IP per 60s | `20` |
| `INSTAFLOW_DOWNLOAD_RATE_LIMIT` | Max `/api/download` requests per IP per 60s | `15` |
| `INSTAFLOW_MAX_CONCURRENT_PER_IP` | Max simultaneous streams per IP | `4` |
| `INSTAFLOW_MAX_CONCURRENT_GLOBAL` | Max simultaneous streams per server instance | `24` |

---

## Development & Testing Commands

```bash
npm run dev         # Start Next.js development server
npm run typecheck   # Run TypeScript strict type checking (tsc --noEmit)
npm run lint        # Run ESLint (Next.js Core Web Vitals + TypeScript rules)
npm test            # Run Vitest unit, security, API, and UI tests
npm run test:watch  # Run Vitest in watch mode
npm run build       # Build optimized production bundle
npm run start       # Run production server locally
```

---

## Deployment Instructions (Vercel & Alternative Scaling Architecture)

### Deploying to Vercel

1. Push your repository to GitHub.
2. Import the project into [Vercel](https://vercel.com) (Next.js framework preset is detected via `vercel.json`).
3. Set `INSTAFLOW_DOWNLOAD_SECRET` (32+ random hex chars) and any authorized provider credentials in Vercel Project Environment Variables.
4. Deploy.

### Serverless Infrastructure Limits & Alternative Architecture

Free/serverless tiers (such as Vercel Hobby) enforce strict execution timeouts, bandwidth quotas, memory caps, and concurrent execution limits:

- **Execution Timeouts & Bandwidth:** Streaming large video files through a serverless function consumes function duration and edge/origin bandwidth. InstaFlow defaults to a `50 MB` (`INSTAFLOW_MAX_DOWNLOAD_BYTES`) transfer limit and `25s` upstream timeout to stay reliable within serverless bounds.
- **Stateless Rate Limiting:** In-memory rate limits operate per runtime instance and reset on cold starts.
- **High-Throughput / Large-Media Alternative:** If workloads exceed serverless bandwidth or duration limits, deploy InstaFlow's Next.js app on a dedicated Node.js container (e.g., Cloud Run, Fly.io, Railway, or Docker behind Nginx/Caddy) with external edge rate limiting (Cloudflare/WAF) or issue direct short-lived authorized CDN redirects where upstream headers and CORS permit.

---

## Security Considerations

- **No Open Proxy:** `/api/download` never accepts raw `url=` parameters; it requires an HMAC-SHA256 signed, expiring ticket generated exclusively by `/api/resolve`.
- **SSRF & Redirect Defense:** All remote requests (`graph.instagram.com`, `graph.facebook.com`, CDN hosts) validate HTTPS, forbid IP literals and credentials/custom ports, resolve DNS via `dns.lookup(..., { all: true })` to block loopback/RFC1918/CGNAT/link-local/IPv4-mapped IPv6 addresses, and inspect every `3xx` redirect hop manually.
- **Response & Header Safety:** Enforces MIME allowlists, byte caps during streaming (`O(chunk)` memory), sanitized `Content-Disposition` filenames, CSP headers, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and zero logging of user-submitted URLs.

---

## Legal & Platform Limitations

- Meta does **not** offer an unauthenticated public API to download arbitrary Instagram posts or Reels.
- **Meta oEmbed Read** strictly forbids extracting, caching, or downloading media files from oEmbed responses; when configured, InstaFlow surfaces embed-only status without enabling downloads.
- **Instagram Graph API** omits `media_url` on videos containing copyrighted/licensed audio or Reels whose owners disabled downloads, and does not provide access to private accounts or personal-account media.
- InstaFlow is an independent project and is **not affiliated with Instagram or Meta Platforms, Inc.**

---

## Contributing

1. Fork the repository and create a feature branch.
2. Maintain strict TypeScript types, Liquid Glass button/card consistency, and security validations.
3. Ensure `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass before submitting a pull request.

## License

Licensed under the [MIT License](./LICENSE).
