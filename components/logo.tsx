import Link from "next/link";

export function Logo({ linked = true }: { linked?: boolean }) {
  const content = (
    <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/60 bg-accent/10 sm:h-8 sm:w-8">
        <span className="font-serif text-[19px] leading-none text-cream sm:text-[22px]">P</span>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink bg-accent" />
      </span>
      <span className="whitespace-nowrap text-[16px] font-semibold tracking-[-0.025em] text-cream sm:text-[21px]">
        What Peter Thinks
      </span>
    </span>
  );

  if (!linked) return content;
  return (
    <Link href="/" aria-label="What Peter Thinks home" className="rounded-md">
      {content}
    </Link>
  );
}
