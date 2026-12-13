import Link from "next/link";
import { InstaFlowLogo } from "./InstaFlowLogo";

export function Navbar() {
  return (
    <header className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
      <div className="flex items-center">
        <Link
          href="/"
          aria-label="InstaFlow home"
          className="glass-focus-ring inline-flex rounded-xl"
        >
          <InstaFlowLogo />
        </Link>
      </div>
    </header>
  );
}
