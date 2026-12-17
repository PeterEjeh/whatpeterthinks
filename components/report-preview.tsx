"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ChatStats, PublicReport, Receipt } from "@/lib/types";

const SLIDE_COUNT = 7;

const participantColors = [
  { dot: "bg-[#f472d0]", text: "text-[#7a235f]", bar: "bg-[#f472d0]" },
  { dot: "bg-[#f5bd00]", text: "text-[#765900]", bar: "bg-[#f5bd00]" },
  { dot: "bg-[#60a5fa]", text: "text-[#1e4f91]", bar: "bg-[#60a5fa]" },
  { dot: "bg-[#a78bfa]", text: "text-[#5839a0]", bar: "bg-[#a78bfa]" },
];

const pastelCards = [
  "bg-[#b8f1df] text-[#173c3d]",
  "bg-[#e0d2ff] text-[#382274]",
  "bg-[#ffd1b6] text-[#6b3515]",
  "bg-[#ffeeb0] text-[#5f4b00]",
  "bg-[#ffc6d2] text-[#8b1740]",
  "bg-[#d6f7ce] text-[#244b2a]",
];

function formatReplyTime(seconds: number | null | undefined): string {
  if (seconds == null) return "—";
  if (seconds < 60) return `${seconds} sec`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hr`;
  return `${Math.round(seconds / 86400)} days`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

function ParticipantLabel({
  name,
  index,
}: {
  name: string;
  index: number;
}) {
  const color = participantColors[index % participantColors.length];
  return (
    <span className={`inline-flex min-w-0 items-center gap-2 font-semibold ${color.text}`}>
      <span className={`h-3 w-3 shrink-0 rounded-full border-2 border-white/80 ${color.dot}`} />
      <span className="truncate">{name}</span>
    </span>
  );
}

function ChatBubble({
  receipt,
  outgoing,
}: {
  receipt: Receipt;
  outgoing: boolean;
}) {
  return (
    <div className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-[1.5] shadow-[0_1px_1px_rgba(0,0,0,0.08)] ${
          outgoing
            ? "rounded-br-md bg-[#d9fdd3] text-[#182b19]"
            : "rounded-bl-md bg-white text-[#202c33]"
        }`}
      >
        {!outgoing && (
          <p className="mb-1 text-[11px] font-semibold text-[#007f69]">
            {receipt.speaker}
          </p>
        )}
        {receipt.quote}
      </div>
    </div>
  );
}

function PreviewFrame({
  slide,
  onBack,
  children,
}: {
  slide: number;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#111b21]">
      <header className="sticky top-0 z-30 border-b border-[#e5e7eb] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[760px] items-center gap-4 px-4 sm:px-7">
          <button
            type="button"
            aria-label={slide === 1 ? "Back to home" : "Previous preview page"}
            onClick={onBack}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#54656f] transition hover:bg-[#f1f3f5]"
          >
            <ArrowLeft size={20} />
          </button>
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-[#e5e7eb]"
            role="progressbar"
            aria-label="Report preview progress"
            aria-valuemin={1}
            aria-valuemax={SLIDE_COUNT}
            aria-valuenow={slide}
          >
            <div
              className="h-full rounded-full bg-[#4f9cf9] transition-[width] duration-300"
              style={{ width: `${(slide / SLIDE_COUNT) * 100}%` }}
            />
          </div>
          <span className="w-12 shrink-0 text-right text-[13px] text-[#54656f]">
            {slide} of {SLIDE_COUNT}
          </span>
        </div>
      </header>
      <main className="whatsapp-wallpaper min-h-[calc(100vh-3.5rem)] px-4 pb-10 pt-8 sm:px-7 sm:pt-12">
        <div className="mx-auto max-w-[650px]">{children}</div>
      </main>
    </div>
  );
}

function SlideTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="mb-6 text-[25px] font-bold leading-tight tracking-[-0.03em] text-[#111b21] sm:text-[30px]">
      {children}
    </h1>
  );
}

function DataCard({
  title,
  children,
  color = pastelCards[0],
}: {
  title: string;
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <section className={`rounded-[22px] p-5 sm:p-6 ${color}`}>
      <h2 className="mb-4 text-[16px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function StatValue({ value, unit }: { value: string | number; unit?: string }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="text-[32px] font-bold leading-none tracking-[-0.04em] sm:text-[38px]">
        {value}
      </span>
      {unit && <span className="text-[13px] font-medium opacity-65">{unit}</span>}
    </p>
  );
}

function MessagesSlide({
  stats,
  names,
  userName,
}: {
  stats: ChatStats | null;
  names: string[];
  userName: string;
}) {
  const participants = stats?.participants ?? [];
  const maxMessages = Math.max(1, ...participants.map((person) => person.messages));
  const totalInitiations = Math.max(
    1,
    ...(stats?.initiators ?? []).map((person) => person.count),
  );

  return (
    <>
      <SlideTitle>Who talks, who starts.</SlideTitle>
      <div className="space-y-3">
        <DataCard title="Messages" color={pastelCards[0]}>
          <div className="grid grid-cols-2 gap-4">
            {participants.map((person, index) => (
              <div key={person.name}>
                <ParticipantLabel name={person.name} index={index} />
                <p className="mt-2 text-[34px] font-bold leading-none tracking-[-0.04em]">
                  {person.messages.toLocaleString("en-US")}
                </p>
              </div>
            ))}
            {participants.length === 0 && (
              <p className="text-sm opacity-70">Message counts are unavailable.</p>
            )}
          </div>
        </DataCard>

        <DataCard title="Share of voice" color={pastelCards[1]}>
          <div className="space-y-4">
            {participants.map((person, index) => (
              <div key={person.name}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[14px] font-semibold">
                  <ParticipantLabel name={person.name} index={index} />
                  <span>{Math.round(person.share)}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-black/10">
                  <div
                    className={`h-full rounded-full ${participantColors[index % participantColors.length].bar}`}
                    style={{ width: `${Math.min(100, Math.max(0, person.share))}%` }}
                  />
                </div>
              </div>
            ))}
            {participants.length === 0 && (
              <p className="text-sm opacity-70">Share of voice is unavailable.</p>
            )}
          </div>
        </DataCard>

        <DataCard title="Who starts the conversation" color={pastelCards[4]}>
          <div className="space-y-3">
            {names.map((name, index) => {
              const starts =
                stats?.initiators.find((person) => person.name === name)?.count ?? 0;
              const share = (starts / totalInitiations) * 100;
              return (
                <div key={name}>
                  <div className="mb-1 flex justify-between gap-3 text-[13px] font-semibold">
                    <span>{name}</span>
                    <span>{Math.round(share)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-black/10">
                    <div
                      className={`h-full rounded-full ${participantColors[index % participantColors.length].bar}`}
                      style={{ width: `${Math.min(100, share)}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {names.length === 0 && (
              <p className="text-sm opacity-70">Conversation starts are unavailable.</p>
            )}
          </div>
        </DataCard>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-[#54656f]">
        Counts come from the messages Peter read. Conversation starts are estimated from
        the chat&apos;s timestamps.
        {userName ? ` Your name in this chat is ${userName}.` : ""}
      </p>
    </>
  );
}

function RhythmSlide({ stats }: { stats: ChatStats | null }) {
  const hours = stats?.hourCounts?.length === 24 ? stats.hourCounts : [];
  const highestHour = Math.max(1, ...hours);
  const busiestHour = hours.indexOf(highestHour);
  const busiestDay = stats?.busiestDay;
  const medianReplies = stats?.replies ?? [];

  return (
    <>
      <SlideTitle>Your rhythm.</SlideTitle>
      <div className="space-y-3">
        <DataCard title="Median reply time" color={pastelCards[1]}>
          <div className="grid grid-cols-2 gap-4">
            {(stats?.participants ?? []).map((person, index) => {
              const reply = medianReplies.find((item) => item.name === person.name);
              return (
                <div key={person.name}>
                  <ParticipantLabel name={person.name} index={index} />
                  <div className="mt-2">
                    <StatValue
                      value={formatReplyTime(reply?.medianSeconds ?? reply?.averageSeconds)}
                    />
                  </div>
                </div>
              );
            })}
            {!stats?.participants.length && (
              <p className="text-sm opacity-70">Reply timing is unavailable.</p>
            )}
          </div>
        </DataCard>

        <DataCard title="Record day" color={pastelCards[2]}>
          {busiestDay ? (
            <div className="flex flex-wrap items-baseline gap-2">
              <StatValue value={busiestDay.count} unit="messages" />
              <span className="text-[13px] opacity-70">
                on {formatDate(busiestDay.date)}
              </span>
            </div>
          ) : (
            <p className="text-sm opacity-70">Daily totals are unavailable.</p>
          )}
        </DataCard>

        <div className="grid grid-cols-2 gap-3">
          <DataCard title="Longest streak" color={pastelCards[0]}>
            <StatValue value={stats?.streakDays ?? "—"} unit="days" />
          </DataCard>
          <DataCard title="Longest silence" color={pastelCards[4]}>
            <StatValue
              value={
                stats?.longestGapHours == null
                  ? "—"
                  : stats.longestGapHours < 24
                    ? Math.round(stats.longestGapHours)
                    : Math.round(stats.longestGapHours / 24)
              }
              unit={
                stats?.longestGapHours == null
                  ? undefined
                  : stats.longestGapHours < 24
                    ? "hrs"
                    : "days"
              }
            />
          </DataCard>
        </div>

        <DataCard title="By hour" color={pastelCards[3]}>
          {hours.length > 0 ? (
            <>
              <div className="flex h-24 items-end gap-[3px]" aria-label="Messages by hour">
                {hours.map((count, hour) => (
                  <div
                    key={hour}
                    className={`min-w-0 flex-1 rounded-t-[5px] ${
                      count === highestHour ? "bg-[#705900]" : "bg-[#bbaa70]/70"
                    }`}
                    style={{ height: `${Math.max(4, (count / highestHour) * 100)}%` }}
                    title={`${hour}:00 — ${count} messages`}
                  />
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[11px] opacity-60">
                <span>00</span>
                <span>06</span>
                <span>12</span>
                <span>18</span>
              </div>
              {hours.some(Boolean) && (
                <p className="mt-3 text-[12px] opacity-65">
                  Busiest hour: {String(busiestHour).padStart(2, "0")}:00
                </p>
              )}
            </>
          ) : (
            <p className="text-sm opacity-70">Hourly activity is unavailable.</p>
          )}
        </DataCard>
      </div>
    </>
  );
}

function QuoteSlide({ receipt }: { receipt: Receipt | undefined }) {
  const wordCount = receipt?.quote.trim().split(/\s+/u).filter(Boolean).length ?? 0;
  return (
    <>
      <SlideTitle>A line worth keeping.</SlideTitle>
      <DataCard title={receipt ? `${receipt.speaker} · from the chat` : "From the chat"} color="#efe7dc">
        {receipt?.verified && receipt.quote ? (
          <>
            <StatValue value={wordCount} unit={wordCount === 1 ? "word" : "words"} />
            <p className="mb-3 mt-2 text-[12px] text-[#54656f]">
              One of the lines Peter paused on
            </p>
            <div className="rounded-2xl rounded-bl-md bg-white p-4 text-[16px] leading-[1.55] text-[#202c33] shadow-[0_1px_1px_rgba(0,0,0,0.08)]">
              {receipt.quote}
            </div>
          </>
        ) : (
          <p className="text-sm opacity-70">No verified quote is available for this preview.</p>
        )}
      </DataCard>
      {receipt && (
        <p className="mt-4 text-[14px] leading-[1.6] text-[#54656f]">{receipt.happened}</p>
      )}
    </>
  );
}

function ReceiptsSlide({
  receipts,
  userName,
}: {
  receipts: Receipt[];
  userName: string;
}) {
  return (
    <>
      <SlideTitle>A few lines from the chat.</SlideTitle>
      <section className="rounded-[22px] bg-[#efe7dc] p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-3 border-b border-black/5 pb-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d9fdd3] font-semibold text-[#386b3a]">
            {initials(userName)}
          </span>
          <div>
            <p className="text-[14px] font-semibold text-[#111b21]">{userName}</p>
            <p className="text-[12px] text-[#667781]">Selected messages</p>
          </div>
        </div>
        <div className="space-y-3">
          {receipts.slice(0, 4).map((receipt, index) => (
            <ChatBubble
              key={`${receipt.messageId}-${index}`}
              receipt={receipt}
              outgoing={receipt.speaker === userName}
            />
          ))}
          {receipts.length === 0 && (
            <p className="rounded-2xl bg-white p-4 text-sm text-[#54656f]">
              No quote receipts are available for this preview.
            </p>
          )}
        </div>
      </section>
      <p className="mt-3 text-[12px] text-[#54656f]">
        These are selected, verified quotes—not a full chat transcript.
      </p>
    </>
  );
}

function ReadSlide({ report }: { report: PublicReport }) {
  const sections = report.report.sections.slice(0, 2);
  return (
    <>
      <SlideTitle>What Peter sees.</SlideTitle>
      <p className="mb-5 text-[16px] leading-[1.6] text-[#54656f]">
        {report.report.deck}
      </p>
      <div className="space-y-3">
        {sections.map((section, index) => (
          <DataCard
            key={`${section.heading}-${index}`}
            title={section.heading}
            color={pastelCards[index % pastelCards.length]}
          >
            <p className="text-[14px] leading-[1.65]">
              {section.paragraphs[0] ?? section.kicker}
            </p>
          </DataCard>
        ))}
        {sections.length === 0 && (
          <DataCard title={report.report.title} color={pastelCards[0]}>
            <p className="text-[14px] leading-[1.65]">{report.report.opening[0]}</p>
          </DataCard>
        )}
      </div>
    </>
  );
}

function WordsSlide({ stats }: { stats: ChatStats | null }) {
  const participants = stats?.participants ?? [];
  const topWords = new Map((stats?.topWords ?? []).map((entry) => [entry.name, entry.words]));
  const topEmojis = new Map(
    (stats?.topEmojis ?? []).map((entry) => [entry.name, entry.emojis]),
  );

  return (
    <>
      <SlideTitle>Your words.</SlideTitle>
      <div className="space-y-3">
        <DataCard title="Most used words" color={pastelCards[0]}>
          <div className="grid grid-cols-2 gap-4">
            {participants.map((person, index) => (
              <div key={person.name}>
                <ParticipantLabel name={person.name} index={index} />
                <ul className="mt-2 space-y-1 text-[15px]">
                  {(topWords.get(person.name) ?? []).map((word) => (
                    <li key={word}>{word}</li>
                  ))}
                </ul>
              </div>
            ))}
            {participants.length === 0 && (
              <p className="text-sm opacity-70">Word counts are unavailable.</p>
            )}
          </div>
        </DataCard>
        <DataCard title="Most used emojis" color={pastelCards[3]}>
          <div className="grid grid-cols-2 gap-4">
            {participants.map((person, index) => (
              <div key={person.name}>
                <ParticipantLabel name={person.name} index={index} />
                <ul className="mt-2 space-y-1 text-[23px]" aria-label={`Top emojis for ${person.name}`}>
                  {(topEmojis.get(person.name) ?? []).map((emoji, emojiIndex) => (
                    <li key={`${emoji}-${emojiIndex}`}>{emoji}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DataCard>
      </div>
    </>
  );
}

export function ReportPreview({
  report,
  onContinue,
  onBackToHome,
}: {
  report: PublicReport;
  onContinue: () => void;
  onBackToHome: () => void;
}) {
  const [slide, setSlide] = useState(1);
  const stats = report.stats;
  const names =
    stats?.participants.map((person) => person.name) ?? report.participants;
  const longestReceipt = [...report.report.receipts]
    .filter((receipt) => receipt.verified && receipt.quote.trim())
    .sort((a, b) => b.quote.length - a.quote.length)[0];

  function previous() {
    if (slide === 1) onBackToHome();
    else setSlide((current) => Math.max(1, current - 1));
  }

  function next() {
    if (slide === SLIDE_COUNT) {
      onContinue();
      return;
    }
    setSlide((current) => Math.min(SLIDE_COUNT, current + 1));
  }

  return (
    <PreviewFrame slide={slide} onBack={previous}>
      {slide === 1 && (
        <>
          <SlideTitle>A little look back.</SlideTitle>
          <div className="rounded-[24px] bg-[#b8f1df] p-6 text-[#173c3d] sm:p-8">
            <p className="text-[14px] font-semibold opacity-75">YOUR CHAT, READ CLOSELY</p>
            <h2 className="mt-3 text-[26px] font-bold leading-tight tracking-[-0.03em] sm:text-[34px]">
              {report.report.title}
            </h2>
            <p className="mt-3 text-[15px] leading-[1.6] opacity-85">
              {report.report.deck}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/60 p-4">
                <p className="text-[12px] opacity-65">Messages</p>
                <p className="mt-1 text-[25px] font-bold">
                  {stats?.totalMessages.toLocaleString("en-US") ?? "—"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/60 p-4">
                <p className="text-[12px] opacity-65">Chat with</p>
                <p className="mt-1 truncate text-[17px] font-bold">
                  {names.filter((name) => name !== report.userName).join(", ") || "your people"}
                </p>
              </div>
            </div>
            <p className="mt-4 text-[12px] opacity-65">
              {formatDate(stats?.firstMessageAt)} — {formatDate(stats?.lastMessageAt)}
            </p>
          </div>
        </>
      )}

      {slide === 2 && (
        <MessagesSlide stats={stats} names={names} userName={report.userName} />
      )}
      {slide === 3 && <RhythmSlide stats={stats} />}
      {slide === 4 && <QuoteSlide receipt={longestReceipt} />}
      {slide === 5 && (
        <ReceiptsSlide receipts={report.report.receipts} userName={report.userName} />
      )}
      {slide === 6 && <ReadSlide report={report} />}
      {slide === 7 && <WordsSlide stats={stats} />}

      <div className="mt-6 flex items-center justify-between gap-3">
        {slide > 1 ? (
          <button
            type="button"
            onClick={previous}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#111b21] bg-white px-4 py-3 text-[14px] font-semibold text-[#111b21] transition hover:bg-[#f1f3f5]"
          >
            <ArrowLeft size={17} />
            Back
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={next}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-black bg-[#303030] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_3px_0_#000] transition hover:bg-[#202020] active:translate-y-[2px] active:shadow-none"
        >
          {slide === SLIDE_COUNT ? "See the report" : "Continue"}
          <ArrowRight size={18} />
        </button>
      </div>
    </PreviewFrame>
  );
}
