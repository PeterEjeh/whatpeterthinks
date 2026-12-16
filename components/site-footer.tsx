import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line/60 bg-ink-soft/60">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-7 px-4 py-10 sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[430px]">
          <Logo />
          <p className="mt-4 text-[14px] leading-[1.65] text-muted">
            Peter is an AI character. Reports are for reflection and fun. They are not
            diagnosis, therapy, or professional advice.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-7 gap-y-3 text-[14px] text-muted">
          <Link href="/start" className="transition hover:text-cream">
            Start a reading
          </Link>
          <Link href="/sample" className="transition hover:text-cream">
            Sample report
          </Link>
          <Link href="/privacy" className="transition hover:text-cream">
            Privacy
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-[1180px] border-t border-line/40 px-4 py-5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint sm:px-8">
        © 2026 What Peter Thinks · Read it twice
      </div>
    </footer>
  );
}
