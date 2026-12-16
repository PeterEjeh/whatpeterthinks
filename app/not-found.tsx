import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-16">
      <div className="w-full max-w-[560px] text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent">
          404 · Nothing on this page
        </p>
        <h1 className="mt-4 font-serif text-[2.4rem] leading-[1] text-cream sm:text-[4rem]">
          This chat has left the room.
        </h1>
        <p className="mx-auto mt-4 max-w-[420px] text-[17px] leading-[1.65] text-muted">
          The report may have been deleted, the share link may be off, or the address is
          wrong.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-cream px-5 py-3 text-[14px] font-semibold text-ink transition hover:bg-accent"
          >
            <ArrowLeft size={16} />
            Back home
          </Link>
          <Link
            href="/sample"
            className="inline-flex rounded-full border border-line px-5 py-3 text-[14px] font-medium text-cream-soft transition hover:border-accent hover:text-accent"
          >
            Read the sample
          </Link>
        </div>
      </div>
    </main>
  );
}
