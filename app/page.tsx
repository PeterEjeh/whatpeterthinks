import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  Quote,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CHAT_TYPES } from "@/lib/types";

const steps = [
  {
    number: "01",
    title: "Hand over the receipts.",
    body: "Paste your chat or drop a .txt / .zip export. Peter finds the cast and counts who starts, who replies and who follows through.",
  },
  {
    number: "02",
    title: "He reads for the pattern.",
    body: "Warmth, effort, avoidance, repair, turning points, the line you underlined twice. Long chats are read in passes so nothing is skipped.",
  },
  {
    number: "03",
    title: "You get a real write-up.",
    body: "A title worth sending to the group. A mirror you did not ask for. Receipts checked against the chat. One next step that fits in a text.",
  },
];

const checkpoints = [
  "What happened stays separate from what it might mean.",
  "Receipts are checked against the messages, not invented.",
  "Fair to the other person, including the counter-evidence.",
  "He will tell you where you are the problem, too.",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-ink">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-24 top-0 h-[420px] w-[420px] rounded-full bg-accent/[0.09] blur-[110px]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -left-32 bottom-0 h-[320px] w-[320px] rounded-full bg-sage/[0.05] blur-[100px]"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid max-w-[1180px] items-center gap-14 px-4 pb-16 pt-10 sm:gap-16 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1.03fr_0.97fr] lg:gap-12 lg:pb-28 lg:pt-20">
            <div className="animate-rise">
              <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                <span className="h-px w-7 bg-accent/70" />
                A second opinion for the group chat
              </p>

              <h1 className="headline-balance mt-5 font-serif text-[2.55rem] leading-[0.97] tracking-[-0.02em] text-cream sm:mt-6 sm:text-[4.4rem] lg:text-[5.15rem]">
                The chat has a pattern.{" "}
                <span className="text-accent">Peter will say it to your face.</span>
              </h1>

              <p className="mt-6 max-w-[570px] text-[17.5px] leading-[1.65] text-muted sm:text-[19px]">
                Paste a chat export. Peter reads every message and writes the honest, funny,
                specific report your friends are too kind to give you.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/start"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition hover:bg-accent-strong sm:w-auto"
                >
                  Show Peter your chat
                  <ArrowRight size={17} strokeWidth={2.2} />
                </Link>
                <Link
                  href="/sample"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-line px-5 py-3.5 text-[15px] font-medium text-cream-soft transition hover:border-accent hover:text-accent sm:w-auto"
                >
                  Read a sample report
                  <ArrowUpRight size={16} />
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-faint">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={15} className="text-sage" />
                  Raw chat is not saved
                </span>
                <span>No account</span>
                <span>Works with .txt and .zip</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[500px] animate-rise [animation-delay:120ms]">
              <div
                className="absolute -right-10 top-12 h-56 w-56 rounded-full border border-accent/25 bg-accent/[0.08]"
                aria-hidden="true"
              />
              <div className="relative rotate-[1.4deg] rounded-[26px] border border-line bg-panel p-5 shadow-[0_36px_80px_rgba(0,0,0,0.45)] sm:p-6">
                <span
                  className="tape -top-3 left-1/2 -translate-x-1/2 -rotate-2"
                  aria-hidden="true"
                />

                <div className="flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                  <span>Case file · 28 messages</span>
                  <span className="flex items-center gap-1.5 text-sage">
                    <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                    Pattern found
                  </span>
                </div>

                <h2 className="mt-5 font-serif text-[2.35rem] leading-[1.02] text-cream sm:text-[2.75rem]">
                  Warm words. Empty calendar.
                </h2>
                <p className="mt-3 text-[14.5px] leading-[1.55] text-muted">
                  The pattern: care that stops at the edge of effort.
                </p>

                <div className="mt-6 space-y-3">
                  <div className="flex justify-start">
                    <div className="max-w-[82%] rounded-[18px] rounded-bl-md border border-line bg-ink-soft px-4 py-2.5">
                      <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-accent">
                        Tomi
                      </p>
                      <p className="mt-1 text-[14.5px] text-cream-soft">my person 😌</p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="max-w-[88%] rounded-[18px] rounded-br-md bg-cream px-4 py-2.5 text-ink">
                      <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-ink/50">
                        Ada
                      </p>
                      <p className="mt-1 text-[14.5px]">
                        I just don&apos;t want to be the only one with a calendar
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[84%] rounded-[18px] rounded-bl-md border border-line bg-ink-soft px-4 py-2.5">
                      <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-accent">
                        Tomi
                      </p>
                      <p className="mt-1 text-[14.5px] text-cream-soft">
                        next week. I mean it this time.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-end justify-between gap-4 border-t border-line/70 pt-4">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">
                      Peter&apos;s read
                    </p>
                    <p className="mt-1.5 max-w-[300px] font-serif text-[1.35rem] leading-[1.25] text-cream-soft">
                      &ldquo;He texts like a boyfriend and books like a stranger.&rdquo;
                    </p>
                  </div>
                  <span className="stamp hidden shrink-0 sm:inline-flex">Read it twice</span>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-2 rotate-[-4deg] rounded-2xl border border-line bg-cream px-4 py-3 text-ink shadow-xl sm:-left-6">
                <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-ink/55">
                  The tone
                </p>
                <p className="mt-0.5 text-[13px] font-semibold">Honest. Not mean.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-line/60 bg-ink-soft/70">
          <div className="mx-auto max-w-[1180px] px-4 py-16 sm:px-8 sm:py-24">
            <div className="max-w-[700px]">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                How the read works
              </p>
              <h2 className="headline-balance mt-4 font-serif text-[2.2rem] leading-[1.02] tracking-[-0.01em] text-cream sm:text-[3.6rem]">
                Less horoscope. More receipts.
              </h2>
              <p className="mt-5 max-w-[590px] text-[17px] leading-[1.65] text-muted">
                Peter is not a summary machine. He reads the whole conversation for the
                thing that keeps happening, then shows you the lines that made him say it.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-[26px] border border-line bg-line md:grid-cols-3">
              {steps.map((step) => (
                <div key={step.number} className="bg-ink p-6 sm:p-8">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-accent">
                    {step.number}
                  </p>
                  <h3 className="mt-5 font-serif text-[2rem] leading-[1.08] text-cream">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[15.5px] leading-[1.65] text-muted">{step.body}</p>
                </div>
              ))}
            </div>

            <p className="mt-6 flex items-start gap-2.5 text-[13px] leading-[1.6] text-faint">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-accent" />
              Receipt quotes are checked against the parsed messages. If a quote cannot be
              found, Peter paraphrases instead of making it up.
            </p>
          </div>
        </section>

        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-[1180px] items-center gap-12 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                Not a horoscope
              </p>
              <h2 className="headline-balance mt-4 font-serif text-[2.2rem] leading-[1.02] tracking-[-0.01em] text-cream sm:text-[3.5rem]">
                Every strong claim comes with a line you can check.
              </h2>
              <p className="mt-5 max-w-[520px] text-[17px] leading-[1.65] text-muted">
                Peter separates the evidence from the interpretation. He tells you what the
                chat shows, what it might mean, and what would change his mind.
              </p>

              <ul className="mt-7 space-y-3.5">
                {checkpoints.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[15.5px] leading-[1.55] text-cream-soft">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage">
                      <Check size={12} strokeWidth={2.6} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>

              <Link
                href="/sample"
                className="mt-8 inline-flex items-center gap-2 text-[14.5px] font-medium text-accent underline decoration-accent/40 underline-offset-4 transition hover:decoration-accent"
              >
                <Eye size={16} />
                Read the full sample report
              </Link>
            </div>

            <div className="relative">
              <div
                className="absolute -left-5 -top-5 h-24 w-24 rounded-2xl border border-line bg-panel-2"
                aria-hidden="true"
              />
              <article className="relative rounded-[28px] border border-line bg-panel/80 p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-accent">
                    Receipt 02 · Tomi
                  </p>
                  <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                    From the chat
                  </span>
                </div>

                <div className="mt-5 flex gap-3">
                  <Quote size={24} className="mt-1 shrink-0 text-accent/60" />
                  <blockquote className="font-serif text-[1.85rem] leading-[1.14] text-cream sm:text-[2.55rem]">
                    book it and I&apos;ll sort the next one, deal?
                  </blockquote>
                </div>

                <div className="mt-7 grid gap-5 border-t border-line/70 pt-5 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                      What happened
                    </p>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-cream-soft/90">
                      He offers to take the next date, but only after you have offered to
                      book the first one.
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                      What Peter thinks
                    </p>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-cream-soft/90">
                      It sounds like balance. In practice, he gets the credit for a plan he
                      has not made yet.
                    </p>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-accent/[0.08] px-4 py-3.5 text-[14px] leading-[1.6] text-cream-soft">
                  <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-accent">
                    The pattern ·{" "}
                  </span>
                  Warmth arriving just before the logistics get handed to you.
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-accent text-accent-ink">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[28px] border-accent-ink/[0.07]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full border-[32px] border-accent-ink/[0.07]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[900px] px-4 py-16 text-center sm:px-8 sm:py-24">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-ink/65">
              Your chat is next
            </p>
            <h2 className="headline-balance mx-auto mt-4 max-w-[760px] font-serif text-[2.35rem] leading-[1] tracking-[-0.015em] sm:text-[4.2rem]">
              Stop rereading the chat. Let Peter read it once.
            </h2>
            <p className="mx-auto mt-5 max-w-[540px] text-[17px] leading-[1.65] text-accent-ink/85">
              Start with the chat you already have open. Bring a second opinion that has
              actually read the whole thing.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/start"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-[15px] font-semibold text-cream transition hover:bg-panel-2 sm:w-auto"
              >
                Show Peter your chat
                <ArrowRight size={17} strokeWidth={2.2} />
              </Link>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent-ink/60">
                Or read the sample first
              </span>
            </div>
          </div>
        </section>

        <section className="border-t border-line/60">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-center gap-2.5 px-4 py-12 sm:px-8">
            <span className="mr-2 font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
              Bring the chat
            </span>
            {CHAT_TYPES.map((item) => (
              <span
                key={item.value}
                className="rounded-full border border-line bg-panel/45 px-3.5 py-2 text-[13px] text-cream-soft"
              >
                <span className="mr-2 text-accent">{item.mark}</span>
                {item.label}
              </span>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
