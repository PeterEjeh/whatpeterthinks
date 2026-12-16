import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:gap-4 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          <Link href="/#how" className="text-[14px] text-muted transition hover:text-cream">
            How it reads
          </Link>
          <Link href="/sample" className="text-[14px] text-muted transition hover:text-cream">
            Sample report
          </Link>
          <Link href="/privacy" className="text-[14px] text-muted transition hover:text-cream">
            Privacy
          </Link>
        </nav>
        <Link
          href="/start"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-cream px-3.5 py-2.5 text-[13px] font-semibold text-ink transition hover:bg-accent sm:min-h-11 sm:px-4 sm:text-[14px]"
        >
          <span className="sm:hidden">Start</span>
          <span className="hidden sm:inline">Show Peter a chat</span>
          <ArrowUpRight size={15} strokeWidth={2.2} />
        </Link>
      </div>
    </header>
  );
}
