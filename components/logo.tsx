import Image from "next/image";
import Link from "next/link";

export function Logo({ linked = true }: { linked?: boolean }) {
  const content = (
    <span className="inline-flex min-w-0 items-center gap-2 sm:gap-2.5">
      <span className="relative h-7 w-7 shrink-0 sm:h-8 sm:w-8">
        <Image
          src="/peter-avatar.jpg"
          alt=""
          width={32}
          height={32}
          priority
          className="h-full w-full rounded-full object-cover ring-1 ring-accent/60"
        />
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
