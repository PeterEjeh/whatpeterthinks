"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Link2,
  Loader2,
  Moon,
  Share2,
  ShieldCheck,
  Sun,
  Trash2,
} from "lucide-react";
import { CopyLine } from "@/components/copy-line";
import { ReportPreview } from "@/components/report-preview";
import { RichText } from "@/components/rich-text";
import type { ChatStats, PublicReport, Receipt } from "@/lib/types";

type ReportMode = "private" | "shared" | "sample";

function formatReportDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function Eyebrow({
  number,
  children,
  tone = "accent",
}: {
  number?: string;
  children: React.ReactNode;
  tone?: "accent" | "ink";
}) {
  return (
    <p
      className={`flex items-center gap-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] ${
        tone === "accent" ? "text-accent" : "text-accent-ink/65"
      }`}
    >
      {number && (
        <span
          className={
            tone === "accent"
              ? "text-faint"
              : "text-accent-ink/45"
          }
        >
          {number}
        </span>
      )}
      <span className={tone === "accent" ? "h-px w-5 bg-accent/60" : "h-px w-5 bg-accent-ink/30"} />
      {children}
    </p>
  );
}

function StatsStrip({ stats }: { stats: ChatStats }) {
  const top = stats.participants[0];
  const starter = stats.initiators[0];
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-[20px] bg-mint p-4 text-mint-ink">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] opacity-60">
          Messages read
        </p>
        <p className="mt-2 font-serif text-[2rem] leading-none">
          {stats.totalMessages.toLocaleString("en-US")}
        </p>
      </div>
      {stats.durationDays !== null && (
        <div className="rounded-[20px] bg-lilac p-4 text-lilac-ink">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] opacity-60">
            Days covered
          </p>
          <p className="mt-2 font-serif text-[2rem] leading-none">{stats.durationDays}</p>
        </div>
      )}
      {top && (
        <div className="rounded-[20px] bg-blush p-4 text-blush-ink">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] opacity-60">
            Top voice
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="font-serif text-[2rem] leading-none">{Math.round(top.share)}%</span>
            <span className="break-words text-[13px] font-medium">{top.name}</span>
          </p>
        </div>
      )}
      {starter && starter.count > 0 && (
        <div className="rounded-[20px] bg-butter p-4 text-butter-ink">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] opacity-60">
            Started most
          </p>
          <p className="mt-2 break-words text-[16px] font-semibold leading-tight">
            {starter.name}
          </p>
        </div>
      )}
    </div>
  );
}

function ReceiptCard({
  receipt,
  index,
  userName,
}: {
  receipt: Receipt;
  index: number;
  userName: string;
}) {
  const hasQuote = receipt.verified && receipt.quote.length > 0;
  const outgoing = receipt.speaker === userName;
  return (
    <article className="rounded-[22px] border border-line bg-panel/55 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
          Receipt {String(index + 1).padStart(2, "0")}
          <span className="text-faint"> · </span>
          <span className="text-cream-soft">{receipt.speaker}</span>
        </p>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
          {hasQuote ? "From the chat" : "From the pattern"}
        </span>
      </div>

      {hasQuote && (
        <div className={`mt-4 flex ${outgoing ? "justify-end" : "justify-start"}`}>
          <blockquote
            className={`max-w-[92%] rounded-2xl px-4 py-3 font-serif text-[1.3rem] leading-[1.35] shadow-[0_1px_1px_rgba(0,0,0,0.08)] sm:text-[1.55rem] ${
              outgoing
                ? "rounded-br-md bg-[#d9fdd3] text-[#182b19]"
                : "rounded-bl-md bg-white text-[#202c33]"
            }`}
          >
            {!outgoing && (
              <span className="mb-1 block font-sans text-[11px] font-semibold text-[#007f69]">
                {receipt.speaker}
              </span>
            )}
            “<RichText text={receipt.quote} />”
          </blockquote>
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-6">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
            What happened
          </p>
          <p className="mt-1.5 text-[15px] leading-[1.6] text-cream-soft/90">
            <RichText text={receipt.happened} />
          </p>
        </div>
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
            What I think it means
          </p>
          <p className="mt-1.5 text-[15px] leading-[1.6] text-cream-soft/90">
            <RichText text={receipt.read} />
          </p>
        </div>
      </div>
    </article>
  );
}

export function ReportView({ report, mode }: { report: PublicReport; mode: ReportMode }) {
  const router = useRouter();
  const [ownerKey, setOwnerKey] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showFullReport, setShowFullReport] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");

  const content = report.report;
  const dateLabel = formatReportDate(report.createdAt);

  useEffect(() => {
    if (mode !== "private") return;
    try {
      setOwnerKey(window.localStorage.getItem(`wpt:owner:${report.id}`));
    } catch {
      setOwnerKey(null);
    }
  }, [mode, report.id]);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("wpt:report-theme");
      if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    } catch {
      // Theme selection still works when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("wpt:report-theme", theme);
    } catch {
      // The selected theme remains active for this report view.
    }
  }, [theme]);

  async function shareOrCopy(url: string) {
    let didNativeShare = false;
    const isTouch =
      typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

    if (isTouch && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: content.title,
          text: "Peter read the chat. Here is what he thinks.",
          url,
        });
        didNativeShare = true;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setShareMessage(didNativeShare ? "Shared. Link copied too." : "Link copied.");
    } catch {
      setShareMessage(didNativeShare ? "Shared." : "Your link is ready below.");
    }
  }

  async function handleShare() {
    if (shareBusy) return;
    setShareError(null);

    if (mode === "sample") {
      await shareOrCopy(`${window.location.origin}/sample`);
      return;
    }
    if (mode === "shared") {
      await shareOrCopy(window.location.href);
      return;
    }

    if (!ownerKey) {
      setShareError(
        "Only the person who made this report can create a share link in this browser.",
      );
      return;
    }

    setShareBusy(true);
    try {
      const response = await fetch(`/api/reports/${report.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerKey, enabled: true }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };
      if (!response.ok || !data.token) {
        throw new Error(data.error || "Could not create a share link.");
      }
      const url = `${window.location.origin}/s/${data.token}`;
      setShareUrl(url);
      await shareOrCopy(url);
    } catch (error) {
      setShareError(error instanceof Error ? error.message : "Could not create a share link.");
    } finally {
      setShareBusy(false);
    }
  }

  async function stopSharing() {
    if (!ownerKey || shareBusy) return;
    setShareBusy(true);
    setShareError(null);
    try {
      const response = await fetch(`/api/reports/${report.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerKey, enabled: false }),
      });
      if (!response.ok) throw new Error("Could not turn off sharing.");
      setShareUrl(null);
      setShareMessage("Sharing is off.");
    } catch (error) {
      setShareError(error instanceof Error ? error.message : "Could not turn off sharing.");
    } finally {
      setShareBusy(false);
    }
  }

  async function copyShareUrl() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareMessage("Link copied.");
    } catch {
      setShareError("Select the link above and copy it.");
    }
  }

  async function handleDelete() {
    if (!ownerKey || deleteBusy) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/reports/${report.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerKey }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not delete this report.");
      }
      try {
        window.localStorage.removeItem(`wpt:owner:${report.id}`);
      } catch {
        // The report is already gone on the server.
      }
      router.push("/");
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete this report.");
      setDeleteBusy(false);
    }
  }

  if (!showFullReport) {
    return (
      <ReportPreview
        report={report}
        onContinue={() => {
          setShowFullReport(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onBackToHome={() => router.push("/")}
      />
    );
  }

  return (
    <div className={`report-theme report-theme-${theme} relative min-h-screen bg-ink text-cream`}>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/90 backdrop-blur-md">
        <div className="relative mx-auto flex h-16 max-w-[1080px] items-center justify-between px-4 sm:h-[72px] sm:px-8">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-panel/70 text-cream transition hover:border-accent hover:text-accent"
          >
            <ArrowLeft size={20} strokeWidth={1.8} />
          </Link>
          <p className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 font-mono text-[9px] uppercase tracking-[0.24em] text-faint sm:block">
            What Peter Thinks
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              aria-pressed={theme === "light"}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3 py-2.5 text-[13px] font-medium text-cream-soft transition hover:border-accent hover:text-accent"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              <span className="hidden sm:inline">
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </span>
            </button>
            <Link
              href="/start"
              className="inline-flex min-h-11 items-center rounded-full border border-line px-4 py-2.5 text-[13px] font-medium text-cream-soft transition hover:border-accent hover:text-accent"
            >
              New chat
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[760px] px-4 pb-20 pt-8 sm:px-8 sm:pb-24 sm:pt-14">
        {(mode === "sample" || mode === "shared") && (
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/[0.08] px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            {mode === "sample" ? "Sample report · Fictional chat" : "Shared reading"}
          </div>
        )}

        <article>
          <header>
            <h1 className="headline-balance font-serif text-[2.3rem] leading-[1] tracking-[-0.015em] text-cream sm:text-[3.9rem] lg:text-[4.45rem]">
              {content.title}
            </h1>
            <p className="mt-5 max-w-[650px] font-serif text-[1.18rem] leading-[1.34] text-cream-soft/85 sm:text-[1.5rem]">
              {content.deck}
            </p>

            {content.inside?.length > 0 && (
              <div className="mt-7">
                <p className="font-serif text-[18px] text-cream">Inside:</p>
                <ul className="mt-3 space-y-2.5 text-[14px] leading-[1.55] text-cream-soft sm:text-[16px]">
                  {content.inside.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span aria-hidden="true" className="shrink-0 text-accent">
                        •
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex items-center gap-3.5 rounded-[24px] border border-line bg-panel/65 p-4 sm:gap-4 sm:p-5">
              <Image
                src="/peter-avatar.jpg"
                alt="Peter"
                width={68}
                height={68}
                priority
                className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-accent/60 sm:h-[68px] sm:w-[68px]"
              />
              <div>
                <p className="text-[17px] font-medium text-cream">Peter</p>
                <p className="mt-0.5 text-[13.5px] leading-[1.45] text-muted sm:text-[15px]">
                  A sharp-eyed friend who has read every message, takes nobody&apos;s side,
                  and still wants this to go well for you.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShare}
              disabled={shareBusy}
              className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-[20px] border border-accent/30 bg-accent px-5 py-4 text-[16px] font-semibold text-accent-ink transition hover:bg-accent-strong active:scale-[0.995] disabled:cursor-wait disabled:opacity-65"
            >
              {shareBusy ? (
                <Loader2 size={19} className="animate-spin" />
              ) : (
                <Share2 size={18} strokeWidth={2} />
              )}
              {shareBusy ? "Making your link…" : shareMessage || "Share the report"}
            </button>

            {shareUrl && mode === "private" && (
              <div className="mt-3 rounded-[18px] border border-line bg-panel/70 p-3.5">
                <div className="flex items-center gap-2">
                  <Link2 size={15} className="shrink-0 text-sage" />
                  <input
                    readOnly
                    aria-label="Public share link"
                    value={shareUrl}
                    onFocus={(event) => event.currentTarget.select()}
                    className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-cream-soft outline-none"
                  />
                  <button
                    type="button"
                    onClick={copyShareUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-cream-soft transition hover:border-accent hover:text-accent"
                  >
                    <Check size={12} className={shareMessage === "Link copied." ? "" : "opacity-60"} />
                    Copy
                  </button>
                </div>
                <button
                  type="button"
                  onClick={stopSharing}
                  disabled={shareBusy}
                  className="mt-2.5 text-[12px] text-muted underline decoration-line underline-offset-4 transition hover:text-accent"
                >
                  Turn off sharing
                </button>
              </div>
            )}

            {shareError && (
              <p role="alert" className="mt-3 text-[13px] leading-[1.5] text-accent">
                {shareError}
              </p>
            )}

            <div className="mt-5 flex items-start gap-3 text-[15px] leading-[1.5] text-muted">
              <ShieldCheck size={19} className="mt-0.5 shrink-0 text-sage" />
              <p>
                Your data stays private and under your control.{" "}
                <Link
                  href="/privacy"
                  className="block w-fit text-cream-soft underline decoration-line underline-offset-4 transition hover:text-accent"
                >
                  Learn more
                </Link>
              </p>
            </div>
          </header>

          <div className="mt-12 space-y-6 text-[20px] leading-[1.64] text-cream/95 sm:text-[21px]">
            {content.opening.map((paragraph, index) => (
              <p key={index}>
                <RichText text={paragraph} />
              </p>
            ))}
          </div>

          {report.stats && <StatsStrip stats={report.stats} />}

          <section className="mt-14" aria-labelledby="receipts-heading">
            <Eyebrow number="01">The receipts</Eyebrow>
            <h2
              id="receipts-heading"
              className="mt-3 font-serif text-[2rem] leading-[1.06] text-cream sm:text-[2.75rem]"
            >
              What I underlined.
            </h2>
            <p className="mt-3 max-w-[560px] text-[16px] leading-[1.62] text-muted">
              The lines I stopped on. First what happened, then what I think it means. No
              mind-reading in either column.
            </p>
            <div className="mt-7 space-y-4">
              {content.receipts.map((receipt, index) => (
                <ReceiptCard
                  key={`${receipt.messageId}-${index}`}
                  receipt={receipt}
                  index={index}
                  userName={report.userName}
                />
              ))}
            </div>
          </section>

          {content.sections.map((section, index) => (
            <section
              key={index}
              className="mt-14 border-t border-line/70 pt-10"
              aria-label={section.heading}
            >
              <Eyebrow number={String(index + 2).padStart(2, "0")}>{section.kicker}</Eyebrow>
              <h2 className="mt-3 font-serif text-[1.95rem] leading-[1.08] text-cream sm:text-[2.6rem]">
                {section.heading}
              </h2>
              <div className="mt-5 space-y-5 text-[19px] leading-[1.68] text-cream/95">
                {section.paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex}>
                    <RichText text={paragraph} />
                  </p>
                ))}
              </div>
            </section>
          ))}

          <section className="mt-16 rounded-[28px] border border-line bg-panel/75 p-6 sm:p-9">
            <Eyebrow>The mirror</Eyebrow>
            <h2 className="mt-3 font-serif text-[1.95rem] leading-[1.08] text-cream sm:text-[2.6rem]">
              {content.mirror.heading}
            </h2>
            <div className="mt-5 space-y-5 text-[18px] leading-[1.68] text-cream-soft/95">
              {content.mirror.body.map((paragraph, index) => (
                <p key={index}>
                  <RichText text={paragraph} />
                </p>
              ))}
            </div>
            <div className="mt-7 border-l-2 border-accent pl-4 font-serif text-[1.55rem] leading-[1.28] text-cream sm:text-[1.72rem]">
              <RichText text={content.mirror.hardTruth} />
            </div>
          </section>

          <section className="mt-14 border-t border-line/70 pt-10">
            <Eyebrow>The other reading</Eyebrow>
            <h2 className="mt-3 font-serif text-[1.95rem] leading-[1.08] text-cream sm:text-[2.6rem]">
              {content.counterRead.heading}
            </h2>
            <div className="mt-5 space-y-5 text-[19px] leading-[1.68] text-cream/95">
              {content.counterRead.body.map((paragraph, index) => (
                <p key={index}>
                  <RichText text={paragraph} />
                </p>
              ))}
            </div>
            <div className="mt-6 rounded-2xl border border-sage/20 bg-sage/[0.06] p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-sage">
                What would change my mind
              </p>
              <p className="mt-2 text-[17px] leading-[1.62] text-cream-soft">
                <RichText text={content.counterRead.whatWouldConfirmIt} />
              </p>
            </div>
          </section>

          <section className="relative mt-16 overflow-hidden rounded-[28px] bg-accent p-6 text-accent-ink sm:p-9">
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border-[20px] border-accent-ink/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full border-[22px] border-accent-ink/10"
              aria-hidden="true"
            />
            <div className="relative">
              <Eyebrow tone="ink">What I&apos;d do next</Eyebrow>
              <h2 className="mt-3 max-w-[560px] font-serif text-[2.05rem] leading-[1.02] sm:text-[3.05rem]">
                {content.nextMove.headline}
              </h2>
              <p className="mt-4 max-w-[620px] text-[17px] leading-[1.64] text-accent-ink/90">
                <RichText text={content.nextMove.body} strongClassName="font-semibold text-accent-ink" />
              </p>

              <div className="mt-7 space-y-3">
                <div className="rounded-[20px] bg-ink p-5 text-cream shadow-[0_10px_30px_rgba(0,0,0,0.16)]">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-accent">
                      Try this
                    </p>
                    <CopyLine text={content.nextMove.tryThis} light />
                  </div>
                  <p className="ml-auto mt-3 max-w-[92%] rounded-2xl rounded-br-md bg-[#d9fdd3] px-4 py-3 font-serif text-[1.3rem] leading-[1.3] text-[#182b19] shadow-[0_1px_1px_rgba(0,0,0,0.08)] sm:text-[1.55rem]">
                    “{content.nextMove.tryThis}”
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[20px] bg-accent-ink/[0.075] p-5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-accent-ink/60">
                      Don&apos;t send
                    </p>
                    <p className="mt-2 text-[15.5px] leading-[1.6] text-accent-ink/90">
                      {content.nextMove.dontSend}
                    </p>
                  </div>
                  <div className="rounded-[20px] bg-accent-ink/[0.075] p-5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-accent-ink/60">
                      Watch for
                    </p>
                    <p className="mt-2 text-[15.5px] leading-[1.6] text-accent-ink/90">
                      <RichText text={content.nextMove.watchFor} strongClassName="font-semibold text-accent-ink" />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-14">
            <p className="font-serif text-[1.5rem] leading-[1.32] text-cream sm:text-[2rem]">
              <RichText text={content.closing} />
            </p>
            <div className="mt-6 flex flex-col items-start gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-serif text-[1.55rem] text-accent">— Peter</p>
              <span className="stamp">Read it twice · What Peter Thinks</span>
            </div>
            <p className="mt-5 text-[13px] leading-[1.65] text-faint">
              This is an interpretation of visible patterns in one chat. It is not a
              diagnosis, a verdict on a person, or a claim to know private feelings. For
              reflection and fun. If something here involves danger, abuse or a crisis, talk
              to a real person you trust or local support.
            </p>
            {mode !== "sample" && (
              <p className="mt-2 text-[12px] text-faint">
                Report opened {dateLabel}. Private readings are unlisted and not indexed.
              </p>
            )}
          </section>

          {mode !== "private" && (
            <div className="mt-12 border-t border-line/70 pt-9 text-center">
              <Link
                href="/start"
                className="inline-flex items-center gap-2 rounded-full bg-cream px-6 py-3.5 text-[15px] font-semibold text-ink transition hover:bg-accent"
              >
                Ask Peter about your own chat
                <ArrowUpRight size={17} />
              </Link>
              <p className="mt-3 text-[13px] text-faint">
                No account. 2 MB limit. Your raw chat is not saved.
              </p>
            </div>
          )}

          {mode === "private" && ownerKey && (
            <div className="mt-12 border-t border-line/70 pt-8">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                    Your report · only you can manage it
                  </p>
                  <p className="mt-1 text-[14px] text-muted">
                    Delete it and the private link and any share link stop working.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {confirmDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleteBusy}
                      className="text-[13px] text-muted underline decoration-line underline-offset-4 transition hover:text-cream"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleteBusy}
                    className="inline-flex items-center gap-2 rounded-full border border-accent/30 px-4 py-2.5 text-[13px] font-medium text-accent transition hover:bg-accent hover:text-accent-ink disabled:cursor-wait disabled:opacity-60"
                  >
                    {deleteBusy ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    {confirmDelete ? "Tap again to delete" : "Delete this report"}
                  </button>
                </div>
              </div>
              {deleteError && (
                <p role="alert" className="mt-3 text-[13px] text-accent">
                  {deleteError}
                </p>
              )}
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
