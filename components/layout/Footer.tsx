import Link from "next/link";
import { InstaFlowLogo } from "./InstaFlowLogo";

export function Footer() {
  return (
    <footer className="relative z-10 mx-auto mt-16 w-full max-w-6xl px-4 pb-8 sm:px-6">
      <div className="flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link href="/" aria-label="InstaFlow home" className="glass-focus-ring rounded-lg">
            <InstaFlowLogo size="sm" />
          </Link>
          <span className="text-xs text-[#71717A]">
            An independent tool, not affiliated with Instagram or Meta
          </span>
        </div>

        <nav aria-label="Legal links" className="flex items-center gap-4 text-xs text-[#A5A5AD]">
          <Link href="/privacy" className="transition-colors hover:text-white">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-white">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
