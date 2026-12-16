export const CHAT_TYPES = [
  {
    value: "partner",
    label: "Romantic",
    blurb: "Partner, crush, talking stage, ex.",
    mark: "♥",
  },
  {
    value: "friend",
    label: "A friend",
    blurb: "Best friend, old friend, one-to-one.",
    mark: "✦",
  },
  {
    value: "group",
    label: "Group chat",
    blurb: "Friends, flatmates, the trip thread.",
    mark: "◎",
  },
  {
    value: "family",
    label: "Family",
    blurb: "Parents, siblings, the family group.",
    mark: "⌂",
  },
  {
    value: "work",
    label: "Work",
    blurb: "Boss, colleague, cofounder, team chat.",
    mark: "▤",
  },
  {
    value: "other",
    label: "Something else",
    blurb: "Anyone you need a second read on.",
    mark: "…",
  },
] as const;

export type ChatType = (typeof CHAT_TYPES)[number]["value"];

export const TONE_OPTIONS = [
  {
    value: "auto",
    label: "Read the room",
    blurb: "Peter matches the chat. Funny when it is funny, serious when it is not.",
  },
  {
    value: "gentle",
    label: "Easy on me",
    blurb: "Still honest. A little softer around the edges.",
  },
  {
    value: "direct",
    label: "No filter",
    blurb: "The full diagnosis of the dynamic, with less cushioning.",
  },
  {
    value: "funny",
    label: "Make me laugh",
    blurb: "Sharper jokes, same care underneath.",
  },
] as const;

export type Tone = (typeof TONE_OPTIONS)[number]["value"];

export type ParseFormat = "whatsapp" | "kakaotalk" | "line" | "generic";

export interface ParsedMessage {
  id: string;
  speaker: string;
  text: string;
  timestamp: string | null;
  dateMs: number | null;
}

export interface ParticipantCount {
  name: string;
  count: number;
}

export interface ParseResult {
  messages: ParsedMessage[];
  participants: ParticipantCount[];
  format: ParseFormat;
  warnings: string[];
}

export interface ParticipantStat {
  name: string;
  messages: number;
  share: number;
  words: number;
  averageWords: number;
  questions: number;
  questionShare: number;
  emoji: number;
}

export interface ChatStats {
  totalMessages: number;
  totalWords: number;
  participants: ParticipantStat[];
  firstMessageAt: string | null;
  lastMessageAt: string | null;
  durationDays: number | null;
  initiators: { name: string; count: number }[];
  replies: { name: string; averageSeconds: number | null; medianSeconds?: number | null }[];
  longestGapHours: number | null;
  busiestDay: { date: string; count: number } | null;
  hourCounts?: number[];
  dayCounts?: Record<string, number>;
  streakDays?: number | null;
  topWords?: { name: string; words: string[] }[];
  topEmojis?: { name: string; emojis: string[] }[];
}

export interface Receipt {
  messageId: string;
  speaker: string;
  quote: string;
  happened: string;
  read: string;
  verified: boolean;
}

export interface ReportSection {
  kicker: string;
  heading: string;
  paragraphs: string[];
}

export interface ReportContent {
  title: string;
  deck: string;
  inside: string[];
  opening: string[];
  receipts: Receipt[];
  sections: ReportSection[];
  mirror: {
    heading: string;
    body: string[];
    hardTruth: string;
  };
  counterRead: {
    heading: string;
    body: string[];
    whatWouldConfirmIt: string;
  };
  nextMove: {
    headline: string;
    body: string;
    tryThis: string;
    dontSend: string;
    watchFor: string;
  };
  closing: string;
}

export interface PublicReport {
  id: string;
  createdAt: string;
  chatType: ChatType;
  userName: string;
  participants: string[];
  stats: ChatStats | null;
  report: ReportContent;
}

export const REPORT_TITLES: Record<ChatType, string> = {
  partner: "Romantic",
  friend: "Friend",
  group: "Group chat",
  family: "Family",
  work: "Work",
  other: "Other",
};
