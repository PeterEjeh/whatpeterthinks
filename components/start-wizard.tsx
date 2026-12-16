"use client";

import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { unzipSync } from "fflate";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { ChatStatsView } from "@/components/chat-stats";
import { Logo } from "@/components/logo";
import { computeStats } from "@/lib/chat/stats";
import {
  MAX_CHAT_CHARS,
  MAX_MESSAGES,
  MIN_MESSAGES,
  parseChat,
} from "@/lib/chat/parse";
import { SAMPLE_CHAT_TEXT } from "@/lib/sample-chat";
import {
  CHAT_TYPES,
  REPORT_TITLES,
  TONE_OPTIONS,
  type ChatType,
  type ParseResult,
  type Tone,
} from "@/lib/types";

type Step = 1 | 2 | 3 | 4 | 5;

const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Type" },
  { id: 2, label: "Chat" },
  { id: 3, label: "Cast" },
  { id: 4, label: "Stats" },
  { id: 5, label: "Read" },
];

const TYPE_MARKS = [
  "bg-mint text-mint-ink",
  "bg-lilac text-lilac-ink",
  "bg-blush text-blush-ink",
  "bg-butter text-butter-ink",
  "bg-peach text-peach-ink",
  "bg-sky text-sky-ink",
];

const PROGRESS_STAGES = [
  { id: "read", label: "Reading every message" },
  { id: "chunks", label: "Reading in passes" },
  { id: "dossier", label: "Building the case file" },
  { id: "write", label: "Writing the report" },
  { id: "check", label: "Checking every receipt" },
  { id: "saved", label: "Closing the file" },
];

const FORMAT_LABELS: Record<ParseResult["format"], string> = {
  whatsapp: "WhatsApp-style export",
  kakaotalk: "KakaoTalk-style export",
  line: "LINE-style export",
  generic: "Plain transcript",
};

function n(value: number): string {
  return value.toLocaleString("en-US");
}

function StepHeading({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="max-w-[680px]">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">{kicker}</p>
      <h1 className="headline-balance mt-3 font-serif text-[2.1rem] leading-[1] tracking-[-0.01em] text-cream sm:text-[3.35rem]">
        {title}
      </h1>
      <p className="mt-4 text-[16px] leading-[1.65] text-muted sm:text-[17px]">{subtitle}</p>
    </div>
  );
}

export function StartWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [chatType, setChatType] = useState<ChatType | null>(null);

  const [mode, setMode] = useState<"paste" | "file">("paste");
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileBusy, setFileBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [userSpeaker, setUserSpeaker] = useState("");
  const [tone, setTone] = useState<Tone>("auto");
  const [context, setContext] = useState("");

  const [generation, setGeneration] = useState<"idle" | "running" | "error">("idle");
  const [progress, setProgress] = useState({ stage: "read", message: "Reading every message." });
  const [genError, setGenError] = useState<string | null>(null);
  const [genCode, setGenCode] = useState<string | null>(null);

  const deferredRawText = useDeferredValue(rawText);
  const isStale = rawText !== deferredRawText;

  const parseResult = useMemo<ParseResult | null>(() => {
    if (!deferredRawText.trim()) return null;
    if (deferredRawText.length > MAX_CHAT_CHARS) return null;
    return parseChat(deferredRawText);
  }, [deferredRawText]);

  const rawTooLong = rawText.length > MAX_CHAT_CHARS;
  const parsedCount = parseResult?.messages.length ?? 0;
  const participants = parseResult?.participants ?? [];
  const tooMany = parsedCount > MAX_MESSAGES;
  const tooFew = parsedCount > 0 && parsedCount < MIN_MESSAGES;
  const ready =
    !rawTooLong &&
    !isStale &&
    parsedCount >= MIN_MESSAGES &&
    parsedCount <= MAX_MESSAGES;

  const castRows = participants.map((person) => ({
    original: person.name,
    count: person.count,
    value: nameMap[person.name] ?? person.name,
    clean: (nameMap[person.name] ?? person.name).trim(),
  }));
  const cleanNames = castRows.map((row) => row.clean);
  const hasEmptyName = cleanNames.some((name) => !name);
  const hasDuplicateName = new Set(cleanNames.filter(Boolean)).size !== cleanNames.filter(Boolean).length;
  const castError = hasEmptyName
    ? "Give every person a name."
    : hasDuplicateName
      ? "Two people have the same name. Make them different."
      : !userSpeaker || !participants.some((person) => person.name === userSpeaker)
        ? "Choose which person is you."
        : null;
  const selectedMe = castRows.find((row) => row.original === userSpeaker);
  const displayNames = Object.fromEntries(
    castRows.map((row) => [row.original, row.clean || row.original]),
  );
  const chatStats = useMemo(
    () => (step >= 4 && parseResult && ready ? computeStats(parseResult.messages) : null),
    [step, parseResult, ready],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  function loadExample() {
    setRawText(SAMPLE_CHAT_TEXT);
    setFileName(null);
    setFileError(null);
    setMode("paste");
  }

  async function handleFile(file: File) {
    setFileError(null);
    const lower = file.name.toLowerCase();

    if (!lower.endsWith(".txt") && !lower.endsWith(".zip")) {
      setFileError("Use a .txt or .zip chat export. PDFs, screenshots and videos do not work.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFileError("That file is too large. Use a chat export under 8 MB.");
      return;
    }

    setFileBusy(true);
    try {
      let text = "";
      if (lower.endsWith(".zip")) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        let entries: Record<string, Uint8Array>;
        try {
          entries = unzipSync(bytes, {
            filter: (entry) => {
              const entryName = entry.name;
              const base = entryName.split("/").pop() ?? "";
              return (
                entryName.toLowerCase().endsWith(".txt") &&
                !entryName.startsWith("__MACOSX/") &&
                !base.startsWith("._") &&
                entry.originalSize <= MAX_CHAT_CHARS * 4
              );
            },
          });
        } catch {
          throw new Error("Could not open that ZIP. Export the chat again without media.");
        }

        const candidates = Object.entries(entries)
          .filter(([entryName]) => {
            const base = entryName.split("/").pop() ?? "";
            return (
              entryName.toLowerCase().endsWith(".txt") &&
              !entryName.startsWith("__MACOSX/") &&
              !base.startsWith("._")
            );
          })
          .sort((a, b) => b[1].length - a[1].length);

        if (candidates.length === 0) {
          throw new Error("No .txt chat file was found inside that ZIP.");
        }
        text = new TextDecoder("utf-8").decode(candidates[0][1]);
      } else {
        text = await file.text();
      }

      if (text.length > MAX_CHAT_CHARS) {
        throw new Error("The text in that file is over the 2 MB limit. Export a shorter date range.");
      }
      if (!text.trim()) {
        throw new Error("That file is empty.");
      }

      setRawText(text);
      setFileName(file.name);
      setMode("file");
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Could not read that file.");
    } finally {
      setFileBusy(false);
    }
  }

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handleFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function goToCast() {
    if (!parseResult || !ready) return;
    setNameMap((previous) => {
      const next: Record<string, string> = {};
      for (const person of parseResult.participants) {
        next[person.name] = previous[person.name]?.trim() ? previous[person.name] : person.name;
      }
      return next;
    });
    setUserSpeaker((previous) =>
      parseResult.participants.some((person) => person.name === previous)
        ? previous
        : (parseResult.participants[0]?.name ?? ""),
    );
    setStep(3);
  }

  async function runGeneration() {
    if (!chatType) return;
    setGeneration("running");
    setGenError(null);
    setGenCode(null);
    setProgress({ stage: "read", message: "Reading every message." });

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText,
          chatType,
          nameMap,
          userSpeaker,
          tone,
          context,
        }),
      });

      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
        };
        setGenCode(data.code ?? null);
        setGenError(data.error || "Peter could not start this report.");
        setGeneration("error");
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let outcome: "done" | "error" | "ended" = "ended";
      let streamError = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex = buffer.indexOf("\n");
        while (newlineIndex !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          newlineIndex = buffer.indexOf("\n");
          if (!line) continue;

          let event: {
            type?: string;
            stage?: string;
            message?: string;
            id?: string;
            ownerKey?: string;
          };
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }

          if (event.type === "stage" && event.message) {
            setProgress({
              stage: event.stage || "read",
              message: event.message,
            });
          } else if (event.type === "error") {
            streamError = event.message || "Peter could not finish this report.";
            outcome = "error";
          } else if (event.type === "done" && event.id && event.ownerKey) {
            try {
              window.localStorage.setItem(`wpt:owner:${event.id}`, event.ownerKey);
            } catch {
              // The report still opens; sharing controls may need this browser's key.
            }
            outcome = "done";
            router.push(`/r/${event.id}`);
          }
        }

        if (outcome !== "ended") break;
      }

      if (outcome === "done") return;
      if (outcome === "error") {
        setGenError(streamError || "Peter could not finish this report.");
        setGeneration("error");
        return;
      }
      setGenError("The connection ended before the report was saved. Try again.");
      setGeneration("error");
    } catch (error) {
      setGenError(
        error instanceof Error && error.name === "AbortError"
          ? "The request took too long. Try again."
          : "Could not reach the server. Check your connection and try again.",
      );
      setGeneration("error");
    }
  }

  function goToStats() {
    if (!parseResult || !ready || castError) return;
    setStep(4);
  }

  function handleAskPeter() {
    if (!chatType || !parseResult || castError) return;
    setStep(5);
    void runGeneration();
  }

  const progressIndex = Math.max(
    0,
    PROGRESS_STAGES.findIndex((item) => item.id === progress.stage),
  );
  const selectedType = CHAT_TYPES.find((item) => item.value === chatType);

  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-line/70">
        <div className="mx-auto flex h-16 max-w-[1080px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:gap-4 sm:px-8">
          <Logo />
          <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
            <ShieldCheck size={14} className="text-sage" />
            <span className="hidden sm:inline">Private by default</span>
            <span className="sm:hidden">Private</span>
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1000px] px-4 pb-20 pt-7 sm:px-8 sm:pb-24 sm:pt-10">
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
            <span>
              Step {step} of 5 · {STEPS[step - 1].label}
            </span>
            <span>{selectedType ? selectedType.label : "A reading by Peter"}</span>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {STEPS.map((item) => (
              <div
                key={item.id}
                className={`h-1 rounded-full transition-colors ${
                  item.id <= step ? "bg-accent" : "bg-line"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-line/80 bg-ink-soft/55 p-4 sm:p-8 lg:p-10">
          {step === 1 && (
            <div className="animate-rise">
              <StepHeading
                kicker="Step 1 · The relationship"
                title="What kind of chat is this?"
                subtitle="Peter adjusts the read to the relationship. The receipts still do the talking. Pick the closest fit."
              />

              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {CHAT_TYPES.map((item, index) => {
                  const active = chatType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setChatType(item.value)}
                      className={`rounded-[20px] border p-4 text-left transition sm:p-5 ${
                        active
                          ? "border-accent bg-accent/[0.08]"
                          : "border-line bg-panel/45 hover:border-cream/25 hover:bg-panel"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl font-serif text-[20px] ${
                            active ? "bg-accent text-accent-ink" : TYPE_MARKS[index % TYPE_MARKS.length]
                          }`}
                        >
                          {item.mark}
                        </span>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            active
                              ? "border-accent bg-accent text-accent-ink"
                              : "border-line text-transparent"
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                      </div>
                      <p className="mt-4 text-[16px] font-medium text-cream">{item.label}</p>
                      <p className="mt-1 text-[13.5px] leading-[1.5] text-muted">{item.blurb}</p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[14px] font-medium text-muted transition hover:text-cream"
                >
                  <ArrowLeft size={16} />
                  Back home
                </Link>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={!chatType}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Add the chat
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-rise">
              <StepHeading
                kicker="Step 2 · The evidence"
                title="Give Peter the receipts."
                subtitle="An exported chat works best. A plain paste is fine too. Peter needs at least 6 messages and 2 MB of text or less."
              />

              <div className="mt-6 inline-flex rounded-full border border-line bg-ink/60 p-1">
                <button
                  type="button"
                  onClick={() => setMode("paste")}
                  className={`rounded-full px-4 py-2.5 text-[13px] font-medium transition ${
                    mode === "paste" ? "bg-cream text-ink" : "text-muted hover:text-cream"
                  }`}
                >
                  Paste messages
                </button>
                <button
                  type="button"
                  onClick={() => setMode("file")}
                  className={`rounded-full px-4 py-2.5 text-[13px] font-medium transition ${
                    mode === "file" ? "bg-cream text-ink" : "text-muted hover:text-cream"
                  }`}
                >
                  Upload a file
                </button>
              </div>

              {mode === "paste" ? (
                <div className="mt-5">
                  <label
                    htmlFor="chat-paste"
                    className="mb-2 block text-[13px] font-medium text-cream-soft"
                  >
                    Chat text
                  </label>
                  <textarea
                    id="chat-paste"
                    value={rawText}
                    onChange={(event) => {
                      setRawText(event.target.value);
                      setFileName(null);
                      setFileError(null);
                    }}
                    rows={12}
                    spellCheck={false}
                    placeholder={
                      "Maya: are we still on for Thursday?\nLeo: should be!! let me check\nMaya: that's what you said last week"
                    }
                    className="w-full resize-y rounded-[20px] border border-line bg-ink/70 p-3.5 font-mono text-[16px] leading-[1.6] text-cream placeholder:text-faint/70 focus:border-accent focus:outline-none sm:p-4 sm:text-[13px] sm:leading-[1.65]"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-faint">
                    <span>
                      {n(rawText.length)} / {n(MAX_CHAT_CHARS)} characters
                    </span>
                    <button
                      type="button"
                      onClick={loadExample}
                      className="inline-flex items-center gap-1.5 text-accent transition hover:text-accent-strong"
                    >
                      <Sparkles size={13} />
                      Load example chat
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5">
                  <div
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`rounded-[22px] border border-dashed p-7 text-center transition sm:p-9 ${
                      isDragging
                        ? "border-accent bg-accent/[0.08]"
                        : "border-line bg-ink/45 hover:border-cream/25"
                    }`}
                  >
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-panel text-accent">
                      {fileBusy ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : (
                        <Upload size={20} />
                      )}
                    </span>
                    <p className="mt-4 text-[16px] font-medium text-cream">
                      {fileBusy ? "Opening the export…" : "Drop a .txt or .zip here"}
                    </p>
                    <p className="mt-1.5 text-[13.5px] leading-[1.55] text-muted">
                      WhatsApp, LINE, KakaoTalk, iMessage text exports, or a plain Name:
                      message file.
                    </p>
                    <input
                      id="chat-file"
                      type="file"
                      accept=".txt,.zip,text/plain,application/zip"
                      className="sr-only"
                      onChange={handleFileInput}
                    />
                    <label
                      htmlFor="chat-file"
                      className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-panel px-5 py-2.5 text-[13.5px] font-medium text-cream transition hover:border-accent hover:text-accent"
                    >
                      <FileText size={15} />
                      Choose a file
                    </label>
                    <p className="mt-3 text-[11.5px] text-faint">Up to 8 MB. Media is ignored.</p>
                  </div>

                  {fileName && (
                    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-sage/20 bg-sage/[0.05] p-4">
                      <FileText size={18} className="shrink-0 text-sage" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-cream">{fileName}</p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          File loaded. Check the preview below.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-faint">
                    <button
                      type="button"
                      onClick={loadExample}
                      className="inline-flex items-center gap-1.5 text-accent transition hover:text-accent-strong"
                    >
                      <Sparkles size={13} />
                      Try the example chat instead
                    </button>
                    <span>No WhatsApp login. No app download.</span>
                  </div>

                  {fileError && (
                    <p role="alert" className="mt-4 rounded-2xl border border-accent/25 bg-accent/[0.06] px-4 py-3 text-[13.5px] leading-[1.55] text-cream-soft">
                      {fileError}
                    </p>
                  )}
                </div>
              )}

              {rawText.trim().length > 0 && (
                <div className="mt-6">
                  {rawTooLong ? (
                    <div className="rounded-[20px] border border-accent/25 bg-accent/[0.06] p-4 text-[13.5px] leading-[1.6] text-cream-soft">
                      This chat is over the 2 MB text limit. Remove older messages or export a
                      shorter date range.
                    </div>
                  ) : isStale ? (
                    <p className="flex items-center gap-2 text-[13px] text-muted">
                      <Loader2 size={14} className="animate-spin text-accent" />
                      Checking the messages…
                    </p>
                  ) : parseResult && parsedCount === 0 ? (
                    <div className="rounded-[20px] border border-accent/25 bg-accent/[0.06] p-4 text-[13.5px] leading-[1.6] text-cream-soft">
                      No messages found. Use a chat export, or write each line as{" "}
                      <span className="font-mono text-[12px] text-cream">Name: message</span>.
                    </div>
                  ) : parseResult && tooMany ? (
                    <div className="rounded-[20px] border border-accent/25 bg-accent/[0.06] p-4 text-[13.5px] leading-[1.6] text-cream-soft">
                      This chat has {n(parsedCount)} messages. The limit is 50,000. Export a
                      shorter date range.
                    </div>
                  ) : parseResult && tooFew ? (
                    <div className="rounded-[20px] border border-gold/25 bg-gold/[0.05] p-4 text-[13.5px] leading-[1.6] text-cream-soft">
                      Only {parsedCount} {parsedCount === 1 ? "message" : "messages"} found.
                      Peter needs at least {MIN_MESSAGES} to see a pattern. Add more of the
                      conversation.
                    </div>
                  ) : parseResult && ready ? (
                    <div className="rounded-[22px] border border-line bg-panel/65 p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 text-[14px] font-medium text-cream">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage text-ink">
                            <Check size={12} strokeWidth={3} />
                          </span>
                          {n(parsedCount)} messages · {participants.length}{" "}
                          {participants.length === 1 ? "person" : "people"}
                        </p>
                        <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-faint">
                          {FORMAT_LABELS[parseResult.format]}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {participants.map((person) => (
                          <span
                            key={person.name}
                            className="rounded-full border border-line bg-ink/60 px-2.5 py-1 text-[12px] text-cream-soft"
                          >
                            {person.name} · {person.count}
                          </span>
                        ))}
                      </div>

                      {parseResult.warnings.map((warning) => (
                        <p key={warning} className="mt-3 text-[12.5px] leading-[1.55] text-gold">
                          {warning}
                        </p>
                      ))}

                      <div className="mt-4 space-y-1.5 border-t border-line/60 pt-3">
                        {parseResult.messages.slice(0, 3).map((message) => (
                          <p key={message.id} className="truncate text-[12.5px] text-muted">
                            <span className="font-medium text-cream-soft">{message.speaker}:</span>{" "}
                            {message.text.replace(/\s+/g, " ")}
                          </p>
                        ))}
                        {parsedCount > 3 && (
                          <p className="text-[11.5px] text-faint">
                            …and {n(parsedCount - 3)} more.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setFileError(null);
                    setStep(1);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[14px] font-medium text-muted transition hover:text-cream"
                >
                  <ArrowLeft size={16} />
                  Chat type
                </button>
                <button
                  type="button"
                  onClick={goToCast}
                  disabled={!ready}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Check the cast
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-rise">
              <StepHeading
                kicker="Step 3 · The cast"
                title="Who is who?"
                subtitle="Fix any names the export got wrong, then mark which person is you. Peter reads from your side without taking your side."
              />

              <div className="mt-8">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-faint">
                    People in this chat
                  </p>
                  <p className="text-[12px] text-faint">Tap “This is me” on one person</p>
                </div>

                <div className="mt-3 space-y-2.5">
                  {castRows.map((row, index) => {
                    const isMe = userSpeaker === row.original;
                    return (
                      <div
                        key={row.original}
                        className={`rounded-[18px] border p-3.5 transition sm:p-4 ${
                          isMe ? "border-accent/50 bg-accent/[0.05]" : "border-line bg-panel/45"
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-ink font-mono text-[10px] text-faint">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 flex-1">
                              <label htmlFor={`cast-name-${index}`} className="sr-only">
                                Name for {row.original}
                              </label>
                              <input
                                id={`cast-name-${index}`}
                                value={row.value}
                                maxLength={50}
                                onChange={(event) =>
                                  setNameMap((previous) => ({
                                    ...previous,
                                    [row.original]: event.target.value,
                                  }))
                                }
                                className="min-h-11 w-full rounded-xl border border-line bg-ink/70 px-3.5 py-2.5 text-[16px] text-cream placeholder:text-faint focus:border-accent focus:outline-none sm:text-[15px]"
                              />
                              <p className="mt-1.5 text-[12px] text-faint">
                                {row.count} {row.count === 1 ? "message" : "messages"} in the export
                                {row.clean && row.clean !== row.original
                                  ? ` · exported as ${row.original}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-pressed={isMe}
                            onClick={() => setUserSpeaker(row.original)}
                            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-medium transition ${
                              isMe
                                ? "border-accent bg-accent text-accent-ink"
                                : "border-line text-cream-soft hover:border-accent/60 hover:text-cream"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                                isMe
                                  ? "border-accent-ink/40 bg-accent-ink"
                                  : "border-faint"
                              }`}
                            >
                              {isMe && <Check size={10} strokeWidth={3} className="text-accent" />}
                            </span>
                            {isMe ? "This is you" : "This is me"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {castError && (
                  <p className="mt-3 text-[13px] text-gold">{castError}</p>
                )}
                {!castError && selectedMe && (
                  <p className="mt-3 text-[13px] text-muted">
                    Peter will address you as{" "}
                    <span className="font-medium text-cream">{selectedMe.clean}</span>.
                  </p>
                )}
              </div>

              <div className="mt-8 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
                <div>
                  <label
                    htmlFor="chat-context"
                    className="text-[13px] font-medium text-cream-soft"
                  >
                    Anything Peter should know?{" "}
                    <span className="font-normal text-faint">Optional</span>
                  </label>
                  <textarea
                    id="chat-context"
                    value={context}
                    onChange={(event) => setContext(event.target.value)}
                    maxLength={600}
                    rows={4}
                    placeholder="For example: We met at work. I moved cities in March. I want a second read, not a verdict."
                    className="mt-2 w-full resize-y rounded-[18px] border border-line bg-ink/70 p-3.5 text-[16px] leading-[1.6] text-cream placeholder:text-faint/75 focus:border-accent focus:outline-none sm:text-[15px]"
                  />
                  <div className="mt-1.5 flex justify-between gap-3 text-[11.5px] text-faint">
                    <span>Background only. The chat still has to back up the read.</span>
                    <span>{context.length}/600</span>
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-medium text-cream-soft">Tone</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {TONE_OPTIONS.map((option) => {
                      const active = tone === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTone(option.value)}
                          className={`rounded-[16px] border p-3 text-left transition ${
                            active
                              ? "border-accent bg-accent/[0.08]"
                              : "border-line bg-panel/40 hover:border-cream/25"
                          }`}
                        >
                          <p className="text-[13.5px] font-medium text-cream">{option.label}</p>
                          <p className="mt-1 text-[12px] leading-[1.5] text-muted">
                            {option.blurb}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[14px] font-medium text-muted transition hover:text-cream"
                >
                  <ArrowLeft size={16} />
                  The chat
                </button>
                <button
                  type="button"
                  onClick={goToStats}
                  disabled={Boolean(castError)}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-35"
                >
                  See the stats
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-rise">
              <StepHeading
                kicker="Step 4 · The numbers"
                title="The stats."
                subtitle="What the chat looks like before Peter reads between the lines. Every number comes straight from your messages."
              />

              {chatStats ? (
                <ChatStatsView stats={chatStats} names={displayNames} />
              ) : (
                <p className="mt-8 text-[14px] text-muted">Preparing the numbers…</p>
              )}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line/60 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-[14px] font-medium text-muted transition hover:text-cream"
                >
                  <ArrowLeft size={16} />
                  The cast
                </button>
                <button
                  type="button"
                  onClick={handleAskPeter}
                  className="inline-flex items-center justify-center gap-2.5 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-accent-ink transition hover:bg-accent-strong"
                >
                  <Sparkles size={17} />
                  Ask Peter to read it
                </button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="animate-rise">
              {generation === "error" ? (
                <div className="mx-auto max-w-[580px] py-4 text-center">
                  <span className="inline-flex rounded-full border border-accent/30 bg-accent/[0.08] px-3.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-accent">
                    Report interrupted
                  </span>
                  <h1 className="headline-balance mt-5 font-serif text-[2.8rem] leading-[0.98] text-cream sm:text-[3.4rem]">
                    Peter hit a wall.
                  </h1>
                  <p className="mt-4 text-[16px] leading-[1.65] text-muted">
                    {genError || "Peter could not finish this report. Try again."}
                  </p>

                  {genCode === "NO_AI_KEY" && (
                    <div className="mt-5 rounded-[20px] border border-line bg-panel/65 p-4 text-left text-[13.5px] leading-[1.65] text-cream-soft">
                      <p>
                        For the owner of this app: add{" "}
                        <code className="rounded bg-ink px-1.5 py-0.5 font-mono text-[12px] text-accent">
                          ARK_API_KEY
                        </code>{" "}
                        to{" "}
                        <code className="rounded bg-ink px-1.5 py-0.5 font-mono text-[12px] text-accent">
                          .env.local
                        </code>
                        , restart the server, then try again.
                      </p>
                      <p className="mt-2 text-muted">
                        The sample report works without a key.
                      </p>
                    </div>
                  )}

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => void runGeneration()}
                      className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-[14px] font-semibold text-accent-ink transition hover:bg-accent-strong"
                    >
                      <RotateCcw size={16} />
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGeneration("idle");
                        setStep(3);
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-[14px] font-medium text-cream-soft transition hover:border-accent hover:text-accent"
                    >
                      Back to the cast
                    </button>
                    {genCode === "NO_AI_KEY" && (
                      <Link
                        href="/sample"
                        className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-[14px] font-medium text-cream-soft transition hover:border-accent hover:text-accent"
                      >
                        Read the sample
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex flex-col items-center text-center">
                    <div className="relative">
                      <Image
                        src="/peter-avatar.jpg"
                        alt="Peter reading"
                        width={86}
                        height={86}
                        priority
                        className="h-[86px] w-[86px] rounded-full object-cover ring-2 ring-accent/60"
                      />
                      <span className="animate-pulse-dot absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-ink bg-accent" />
                    </div>
                    <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.2em] text-accent">
                      Peter is reading
                    </p>
                    <h1
                      aria-live="polite"
                      className="headline-balance mt-3 max-w-[650px] font-serif text-[2.6rem] leading-[1.01] text-cream sm:text-[3.25rem]"
                    >
                      {progress.message}
                    </h1>
                    <p className="mt-4 max-w-[480px] text-[15.5px] leading-[1.65] text-muted">
                      Most reports take 30 to 90 seconds. Longer chats are read in passes, one at
                      a time. Keep this tab open. If the model is busy, wait a minute and press Try
                      again; finished passes are kept.
                    </p>
                  </div>

                  <div className="mx-auto mt-9 max-w-[520px] space-y-1.5">
                    {PROGRESS_STAGES.map((item, index) => {
                      const active = progress.stage === item.id;
                      const complete = index < progressIndex;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition ${
                            active
                              ? "bg-accent/[0.08] text-cream"
                              : complete
                                ? "text-cream-soft"
                                : "text-faint"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              complete
                                ? "border-sage/50 bg-sage/15 text-sage"
                                : active
                                  ? "border-accent text-accent"
                                  : "border-line"
                            }`}
                          >
                            {complete ? (
                              <Check size={11} strokeWidth={3} />
                            ) : active ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                            )}
                          </span>
                          <span className="text-[14px]">{item.label}</span>
                          {item.id === "chunks" && (
                            <span className="ml-auto font-mono text-[8px] uppercase tracking-[0.14em] text-faint">
                              long chats
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mx-auto mt-8 flex max-w-[560px] flex-wrap justify-center gap-x-5 gap-y-2 border-t border-line/60 pt-5 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                    <span>{chatType ? REPORT_TITLES[chatType] : "Reading"}</span>
                    <span>{n(parseResult?.messages.length ?? 0)} messages</span>
                    <span>
                      {participants.length} {participants.length === 1 ? "person" : "people"}
                    </span>
                    <span>{selectedMe?.clean || "You"}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mt-5 flex items-start justify-center gap-2 text-center text-[12px] leading-[1.55] text-faint">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-sage" />
          <span>
            Your raw chat is sent to the AI provider for this report and is not saved.{" "}
            <Link
              href="/privacy"
              className="text-cream-soft underline decoration-line underline-offset-4 transition hover:text-accent"
            >
              How it works
            </Link>
          </span>
        </p>
      </main>
    </div>
  );
}
