import type {
  ParseFormat,
  ParseResult,
  ParsedMessage,
  ParticipantCount,
} from "@/lib/types";

export const MAX_CHAT_CHARS = 2_000_000;
export const MAX_MESSAGES = 50_000;
export const MIN_MESSAGES = 6;

const INVISIBLE_CHARS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const ODD_SPACES = /[\u00a0\u202f\u2009]/g;

const MEDIA_ONLY =
  /^<?\s*(?:media|image|video|audio|voice message|sticker|gif|document|contact card|live location|location)\s+omitted\s*>?$/i;

const DELETED_ONLY =
  /^(?:this message was deleted|you deleted this message|.+ deleted this message)$/i;

const SERVICE_TEXT =
  /^(?:messages and calls are end-to-end encryption|you changed the subject to|.+ changed the subject to|.+ changed this group'?s icon|.+ changed the group description|.+ created group|.+ added you|.+ joined using this group'?s invite link|.+ changed their phone number|security code changed|waiting for this message)/i;

function cleanLine(value: string): string {
  return value
    .replace(INVISIBLE_CHARS, "")
    .replace(ODD_SPACES, " ")
    .replace(/\s+$/g, "")
    .trim();
}

function normaliseDateString(raw: string): string {
  return cleanLine(raw)
    .replace(/^(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)[a-z]*\.?,?\s+/i, "")
    .replace(/,/g, " ")
    .replace(/(\d)\s*([ap])\.?\s*m\.?/gi, "$1 $2m")
    .replace(/\s+/g, " ")
    .trim();
}

function buildTimestamp(
  yearRaw: number,
  month: number,
  day: number,
  hourRaw: number,
  minute: number,
  second: number,
  meridiem: string | undefined,
): number | null {
  let year = yearRaw;
  if (year < 100) year += year < 70 ? 2000 : 1900;
  let hour = hourRaw;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem.toLowerCase() === "p" ? 12 : 0);
  }

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const ms = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

export function parseTimestamp(raw: string): number | null {
  const value = normaliseDateString(raw);

  const iso = value.match(
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap])m)?$/i,
  );
  if (iso) {
    return buildTimestamp(
      Number(iso[1]),
      Number(iso[2]),
      Number(iso[3]),
      Number(iso[4]),
      Number(iso[5]),
      Number(iso[6] ?? 0),
      iso[7],
    );
  }

  const dayFirst = value.match(
    /^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([ap])m)?$/i,
  );
  if (dayFirst) {
    const first = Number(dayFirst[1]);
    const second = Number(dayFirst[2]);
    let day = first;
    let month = second;
    if (first <= 12 && second > 12) {
      day = second;
      month = first;
    }
    return buildTimestamp(
      Number(dayFirst[3]),
      month,
      day,
      Number(dayFirst[4]),
      Number(dayFirst[5]),
      Number(dayFirst[6] ?? 0),
      dayFirst[7],
    );
  }

  return null;
}

function validSpeaker(raw: string): boolean {
  const name = raw.trim();
  if (!name || name.length > 50) return false;
  if (/^(?:https?|www|mailto)$/i.test(name)) return false;
  if (/^\d{1,2}$/.test(name)) return false;
  if (/^[\d\s:./-]+$/.test(name) && !/^\+/.test(name) && !/\d{5,}/.test(name)) {
    return false;
  }
  return /[\p{L}\p{N}]/u.test(name);
}

interface LineParse {
  timestamp: string | null;
  dateMs: number | null;
  speaker: string;
  text: string;
  format: ParseFormat;
}

function parseLine(line: string): LineParse | null {
  // [03/09/26, 19:04] Tomi: message  |  [2026-09-03 19:04] Tomi: message
  const bracket = line.match(/^\[([^\]]{4,50})\]\s*([^:\n]{1,50}?):\s?(.*)$/);
  if (bracket) {
    const dateMs = parseTimestamp(bracket[1]);
    if (dateMs !== null && validSpeaker(bracket[2])) {
      return {
        timestamp: normaliseDateString(bracket[1]),
        dateMs,
        speaker: bracket[2].trim(),
        text: bracket[3],
        format: "whatsapp",
      };
    }
  }

  // 16/12/2026, 08:10 - Tomi: message
  const dashIndex = line.indexOf(" - ");
  if (dashIndex > 5) {
    const left = line.slice(0, dashIndex);
    const right = line.slice(dashIndex + 3);
    const dateMs = parseTimestamp(left);
    if (dateMs !== null) {
      const match = right.match(/^([^:\n]{1,50}?):\s?(.*)$/);
      if (match && validSpeaker(match[1])) {
        return {
          timestamp: normaliseDateString(left),
          dateMs,
          speaker: match[1].trim(),
          text: match[2],
          format: "whatsapp",
        };
      }
      return null;
    }
  }

  // 2026년 9월 3일 오후 7:04, Tomi : message
  const korean = line.match(
    /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*(오전|오후)?\s*(\d{1,2}):(\d{2}),?\s*([^:\n]{1,50}?)\s*:\s?(.*)$/,
  );
  if (korean && validSpeaker(korean[7])) {
    let hour = Number(korean[5]);
    if (korean[4] === "오후" && hour < 12) hour += 12;
    if (korean[4] === "오전" && hour === 12) hour = 0;
    const dateMs = buildTimestamp(
      Number(korean[1]),
      Number(korean[2]),
      Number(korean[3]),
      hour,
      Number(korean[6]),
      0,
      undefined,
    );
    if (dateMs !== null) {
      return {
        timestamp: `${korean[1]}-${korean[2].padStart(2, "0")}-${korean[3].padStart(2, "0")} ${String(hour).padStart(2, "0")}:${korean[6]}`,
        dateMs,
        speaker: korean[7].trim(),
        text: korean[8],
        format: "kakaotalk",
      };
    }
  }

  // LINE desktop text export: 2026.09.03 19:04<TAB>Tomi<TAB>message
  const lineTab = line.match(
    /^(\d{4}[./-]\d{1,2}[./-]\d{1,2})\s+(\d{1,2}:\d{2})\t+([^\t]{1,50})\t+(.*)$/,
  );
  if (lineTab && validSpeaker(lineTab[3])) {
    const dateMs = parseTimestamp(`${lineTab[1]} ${lineTab[2]}`);
    if (dateMs !== null) {
      return {
        timestamp: `${lineTab[1]} ${lineTab[2]}`,
        dateMs,
        speaker: lineTab[3].trim(),
        text: lineTab[4],
        format: "line",
      };
    }
  }

  // Plain "Name: message" transcript.
  const generic = line.match(/^([^:\n]{1,50}?):\s?(.*)$/);
  if (generic && validSpeaker(generic[1])) {
    return {
      timestamp: null,
      dateMs: null,
      speaker: generic[1].trim(),
      text: generic[2],
      format: "generic",
    };
  }

  return null;
}

function isServiceLine(line: string): boolean {
  let candidate = line;
  const dashIndex = line.indexOf(" - ");
  if (dashIndex > 5 && parseTimestamp(line.slice(0, dashIndex)) !== null) {
    candidate = line.slice(dashIndex + 3).trim();
  }
  return SERVICE_TEXT.test(candidate);
}

function isSkippableMessage(text: string): boolean {
  const value = cleanLine(text);
  if (!value) return true;
  if (MEDIA_ONLY.test(value)) return true;
  if (DELETED_ONLY.test(value)) return true;
  return false;
}

export function parseChat(raw: string): ParseResult {
  const source = raw.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const lines = source.split("\n");

  const rawMessages: {
    speaker: string;
    text: string;
    timestamp: string | null;
    dateMs: number | null;
  }[] = [];

  let format: ParseFormat = "generic";
  let formatLocked = false;
  let acceptContinuation = false;

  for (const sourceLine of lines) {
    const line = cleanLine(sourceLine);
    if (!line) continue;

    const parsed = parseLine(line);
    if (parsed) {
      if (parsed.format === "generic" && formatLocked) {
        if (acceptContinuation && rawMessages.length > 0) {
          rawMessages[rawMessages.length - 1].text += `\n${line}`;
        }
        continue;
      }

      if (parsed.format !== "generic" && !formatLocked) {
        format = parsed.format;
        formatLocked = true;
      }

      if (isSkippableMessage(parsed.text) || isServiceLine(line)) {
        acceptContinuation = false;
        continue;
      }

      rawMessages.push({
        speaker: parsed.speaker.trim().replace(/\s+/g, " "),
        text: parsed.text.trim(),
        timestamp: parsed.timestamp,
        dateMs: parsed.dateMs,
      });
      acceptContinuation = true;
      continue;
    }

    if (isServiceLine(line)) {
      acceptContinuation = false;
      continue;
    }

    if (acceptContinuation && rawMessages.length > 0) {
      rawMessages[rawMessages.length - 1].text += `\n${line}`;
    }
  }

  const messages: ParsedMessage[] = [];
  for (const item of rawMessages) {
    const text = item.text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) continue;
    messages.push({
      id: `M${String(messages.length + 1).padStart(4, "0")}`,
      speaker: item.speaker,
      text,
      timestamp: item.timestamp,
      dateMs: item.dateMs,
    });
  }

  const counts = new Map<string, { count: number; first: number }>();
  messages.forEach((message, index) => {
    const existing = counts.get(message.speaker);
    if (existing) existing.count += 1;
    else counts.set(message.speaker, { count: 1, first: index });
  });

  const participants: ParticipantCount[] = [...counts.entries()]
    .map(([name, info]) => ({ name, count: info.count, first: info.first }))
    .sort((a, b) => b.count - a.count || a.first - b.first)
    .map(({ name, count }) => ({ name, count }));

  const warnings: string[] = [];
  if (messages.length === 0) {
    warnings.push("No messages found. Use a chat export or a simple Name: message format.");
  } else if (format === "generic") {
    warnings.push("No timestamps found. Peter can still read the pattern, but timing facts will be skipped.");
  }
  if (participants.length === 1) {
    warnings.push("Only one speaker was found. A report works best with a two-person or group chat.");
  }

  return { messages, participants, format, warnings };
}

export function participantSummary(result: ParseResult) {
  return result.participants.map((participant) => `${participant.name} (${participant.count})`).join(", ");
}
