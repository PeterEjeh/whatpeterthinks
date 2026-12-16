import type { ChatStats, ParsedMessage, ParticipantStat } from "@/lib/types";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu;
const EMOJI_PATTERN =
  /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}(?:\uFE0F)?)*/gu;

const STOPWORDS = new Set(
  (
    "a about above after again against all am an and any are aren't as at be because been before " +
    "being below between both but by can can't cannot could couldn't did didn't do does doesn't " +
    "doing don't down during each few for from further had hadn't has hasn't have haven't having " +
    "he her here hers herself him himself his how i i'd i'll i'm i've if in into is isn't it it's " +
    "its itself just let's me more most mustn't my myself no nor not of off on once only or other " +
    "ought our ours ourselves out over own same shan't she should shouldn't so some such than that " +
    "that's the their theirs them themselves then there there's these they this those through to " +
    "too under until up very was wasn't we were weren't what what's when where which while who " +
    "whom why will with won't would wouldn't you your yours yourself yourselves yep yeah yes ok " +
    "okay lol lmao omg hey hi hello haha hahaha im ive dont didnt cant wont isnt arent thats whats " +
    "gonna wanna gotta really still also got get one two now then them they're you're we're " +
    "les des une est pas pour que qui dans sur avec mais tout tous elle nous vous ils elles " +
    "der die das und ist nicht ich du er sie wir ihr mit für auf ein eine einen dem den"
  ).split(/\s+/),
);

function countWords(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

function extractEmojis(text: string): string[] {
  return text.match(EMOJI_PATTERN) ?? [];
}

function round(value: number, places = 1): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function bump(map: Map<string, number>, key: string): void {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function topKeys(map: Map<string, number> | undefined, limit: number): string[] {
  if (!map) return [];
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([key]) => key);
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return Math.round(sorted[middle]);
  return Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export function computeStats(messages: ParsedMessage[]): ChatStats {
  const totalMessages = messages.length;
  const totalWords = messages.reduce((sum, message) => sum + countWords(message.text), 0);

  const bySpeaker = new Map<string, ParticipantStat>();
  const wordCounts = new Map<string, Map<string, number>>();
  const emojiCounts = new Map<string, Map<string, number>>();

  for (const message of messages) {
    let stat = bySpeaker.get(message.speaker);
    if (!stat) {
      stat = {
        name: message.speaker,
        messages: 0,
        share: 0,
        words: 0,
        averageWords: 0,
        questions: 0,
        questionShare: 0,
        emoji: 0,
      };
      bySpeaker.set(message.speaker, stat);
    }
    stat.messages += 1;
    stat.words += countWords(message.text);
    if (message.text.includes("?")) stat.questions += 1;
    const emojis = extractEmojis(message.text);
    stat.emoji += emojis.length;

    let personWords = wordCounts.get(message.speaker);
    if (!personWords) {
      personWords = new Map();
      wordCounts.set(message.speaker, personWords);
    }
    for (const rawWord of message.text.match(WORD_PATTERN) ?? []) {
      const word = rawWord.toLowerCase().replace(/’/g, "'").replace(/'s$/, "");
      if (word.length < 3) continue;
      if (/^\d+$/.test(word)) continue;
      if (STOPWORDS.has(word)) continue;
      bump(personWords, word);
    }

    let personEmojis = emojiCounts.get(message.speaker);
    if (!personEmojis) {
      personEmojis = new Map();
      emojiCounts.set(message.speaker, personEmojis);
    }
    for (const emoji of emojis) bump(personEmojis, emoji);
  }

  const participants = [...bySpeaker.values()]
    .map((stat) => ({
      ...stat,
      share: totalMessages ? round((stat.messages / totalMessages) * 100) : 0,
      averageWords: stat.messages ? round(stat.words / stat.messages) : 0,
      questionShare: stat.messages ? round((stat.questions / stat.messages) * 100) : 0,
    }))
    .sort((a, b) => b.messages - a.messages || a.name.localeCompare(b.name));

  const timed = messages.filter(
    (message): message is ParsedMessage & { dateMs: number } =>
      typeof message.dateMs === "number" && Number.isFinite(message.dateMs),
  );

  let firstMessageAt: string | null = null;
  let lastMessageAt: string | null = null;
  let durationDays: number | null = null;
  let longestGapHours: number | null = null;

  if (timed.length > 0) {
    const firstMs = timed[0].dateMs;
    const lastMs = timed[timed.length - 1].dateMs;
    firstMessageAt = new Date(firstMs).toISOString();
    lastMessageAt = new Date(lastMs).toISOString();
    if (lastMs >= firstMs) {
      durationDays = Math.max(1, Math.round((lastMs - firstMs) / DAY_MS));
    }
  }

  const initiatorCounts = new Map<string, number>();
  const replySamples = new Map<string, number[]>();
  const dayCounts = new Map<string, number>();
  const hourCounts = new Array<number>(24).fill(0);

  let previousTimed: (ParsedMessage & { dateMs: number }) | null = null;
  let previousAny: ParsedMessage | null = null;

  for (const message of messages) {
    const hasTime = typeof message.dateMs === "number" && Number.isFinite(message.dateMs);

    if (hasTime) {
      const ms = message.dateMs as number;
      const day = new Date(ms).toISOString().slice(0, 10);
      dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
      hourCounts[new Date(ms).getUTCHours()] += 1;

      if (!previousTimed) {
        initiatorCounts.set(message.speaker, (initiatorCounts.get(message.speaker) ?? 0) + 1);
      } else {
        const gap = ms - previousTimed.dateMs;
        if (gap > 0) {
          const gapHours = gap / (60 * 60 * 1000);
          if (longestGapHours === null || gapHours > longestGapHours) {
            longestGapHours = round(gapHours);
          }
          if (gap >= SIX_HOURS_MS) {
            initiatorCounts.set(message.speaker, (initiatorCounts.get(message.speaker) ?? 0) + 1);
          }
          if (message.speaker !== previousTimed.speaker) {
            const seconds = gap / 1000;
            if (seconds >= 5 && seconds <= 86_400) {
              const samples = replySamples.get(message.speaker) ?? [];
              samples.push(seconds);
              replySamples.set(message.speaker, samples);
            }
          }
        }
      }
      previousTimed = message as ParsedMessage & { dateMs: number };
    } else if (!previousAny) {
      initiatorCounts.set(message.speaker, (initiatorCounts.get(message.speaker) ?? 0) + 1);
    }

    previousAny = message;
  }

  const timedCount = timed.length;
  const initiators =
    timedCount > 0 || messages.length > 0
      ? [...initiatorCounts.entries()]
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      : [];

  const replies = participants.map((participant) => {
    const samples = replySamples.get(participant.name) ?? [];
    return {
      name: participant.name,
      averageSeconds:
        samples.length > 0
          ? Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length)
          : null,
      medianSeconds: median(samples),
    };
  });

  let busiestDay: { date: string; count: number } | null = null;
  for (const [date, count] of dayCounts.entries()) {
    if (!busiestDay || count > busiestDay.count) busiestDay = { date, count };
  }

  let streakDays: number | null = null;
  const sortedDays = [...dayCounts.keys()].sort();
  if (sortedDays.length > 0) {
    let current = 0;
    let longest = 0;
    let previousMs: number | null = null;
    for (const day of sortedDays) {
      const ms = Date.parse(`${day}T00:00:00Z`);
      if (previousMs !== null && ms - previousMs === DAY_MS) current += 1;
      else current = 1;
      if (current > longest) longest = current;
      previousMs = ms;
    }
    streakDays = longest;
  }

  return {
    totalMessages,
    totalWords,
    participants,
    firstMessageAt,
    lastMessageAt,
    durationDays,
    initiators,
    replies,
    longestGapHours,
    busiestDay,
    hourCounts,
    dayCounts: Object.fromEntries(dayCounts),
    streakDays,
    topWords: participants.map((participant) => ({
      name: participant.name,
      words: topKeys(wordCounts.get(participant.name), 3),
    })),
    topEmojis: participants.map((participant) => ({
      name: participant.name,
      emojis: topKeys(emojiCounts.get(participant.name), 3),
    })),
  };
}
