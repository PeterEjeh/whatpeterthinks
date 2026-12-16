import test from "node:test";
import assert from "node:assert/strict";
import { parseChat, parseTimestamp } from "../lib/chat/parse";
import { computeStats } from "../lib/chat/stats";
import { normalizeForQuote, verifyReceipts } from "../lib/ai/quote";
import { SAMPLE_CHAT_TEXT } from "../lib/sample-chat";
import { SAMPLE_REPORT } from "../lib/sample";

test("parses a WhatsApp-style export with iOS dates, media and multiline text", () => {
  const raw = [
    "[16/12/2026, 8:10:58 AM] Sam: are we still on?",
    "[16/12/2026, 8:12:00 AM] Jo: yes!!",
    "",
    "[16/12/2026, 8:13:00 AM] Sam: <Media omitted>",
    "[16/12/2026, 8:14:00 AM] Jo: line one",
    "line two",
    "[16/12/2026, 8:15:00 AM] Sam: great",
  ].join("\n");

  const result = parseChat(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.messages.length, 4);
  assert.equal(result.messages[0].id, "M0001");
  assert.equal(result.messages[0].dateMs, Date.UTC(2026, 11, 16, 8, 10, 58));
  assert.equal(result.messages[2].text, "line one\nline two");
  assert.deepEqual(
    result.participants.map((person) => [person.name, person.count]),
    [
      ["Sam", 2],
      ["Jo", 2],
    ],
  );
});

test("parses Android WhatsApp lines and skips service messages", () => {
  const raw = [
    "16/12/2026, 08:10 - Messages and calls are end-to-end encrypted. Tap to learn more.",
    "16/12/2026, 08:11 - Maya: I'm in",
    "16/12/2026, 08:12 - Leo: Note: bring snacks",
    "16/12/2026, 08:13 - Maya: good",
    "16/12/2026, 08:14 - Leo: ok",
    "16/12/2026, 08:15 - Maya: done",
  ].join("\n");

  const result = parseChat(raw);
  assert.equal(result.format, "whatsapp");
  assert.equal(result.messages.length, 5);
  assert.equal(result.messages[0].text, "I'm in");
  assert.equal(result.messages[1].speaker, "Leo");
  assert.equal(result.messages[1].text, "Note: bring snacks");
});

test("parses generic Name: message transcripts without timestamps", () => {
  const raw = "Ada: one\nTomi: two\nAda: three\nTomi: four\nAda: five\nTomi: six";
  const result = parseChat(raw);
  assert.equal(result.format, "generic");
  assert.equal(result.messages.length, 6);
  assert.equal(result.messages[0].dateMs, null);
  assert.ok(result.warnings.some((warning) => warning.includes("No timestamps")));
  assert.equal(result.participants[0].name, "Ada");
  assert.equal(result.participants[1].name, "Tomi");
});

test("parses Korean KakaoTalk timestamps with 오후", () => {
  const raw = [
    "2026년 9월 3일 오후 7:04, Tomi : hey",
    "2026년 9월 3일 오후 7:06, Ada : hi",
  ].join("\n");
  const result = parseChat(raw);
  assert.equal(result.format, "kakaotalk");
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0].dateMs, Date.UTC(2026, 8, 3, 19, 4, 0));
  assert.equal(result.messages[0].timestamp, "2026-09-03 19:04");
});

test("parseTimestamp handles day-first and ISO dates", () => {
  assert.equal(parseTimestamp("03/09/2026 19:04"), Date.UTC(2026, 8, 3, 19, 4, 0));
  assert.equal(parseTimestamp("12/16/26, 8:10 AM"), Date.UTC(2026, 11, 16, 8, 10, 0));
  assert.equal(parseTimestamp("not a date"), null);
});

test("computes counts, questions, timing facts and initiators", () => {
  const result = parseChat(SAMPLE_CHAT_TEXT);
  const stats = computeStats(result.messages);

  assert.equal(stats.totalMessages, 28);
  assert.equal(stats.durationDays, 18);
  assert.equal(stats.participants[0].name, "Tomi");
  assert.equal(stats.participants[0].messages, 16);
  assert.equal(stats.participants[1].name, "Ada");
  assert.equal(stats.participants[1].messages, 12);
  assert.ok(stats.participants[1].questions >= 5);
  assert.equal(stats.initiators[0].name, "Ada");
  assert.ok(stats.longestGapHours !== null && stats.longestGapHours > 100);
  assert.ok(stats.replies.every((reply) => reply.averageSeconds !== null));
  assert.ok(stats.busiestDay && stats.busiestDay.count >= 1);
});

test("computes reply medians, hours, calendar days, streak and favourite words", () => {
  const raw = [
    "16/12/2026, 22:10 - Sam: morning morning coffee",
    "16/12/2026, 22:12 - Jo: coffee coffee yeah",
    "17/12/2026, 09:00 - Sam: coffee ready?",
    "17/12/2026, 09:04 - Jo: ready! 😂😂",
    "18/12/2026, 10:00 - Sam: hello hello",
    "18/12/2026, 10:10 - Jo: hello 😂",
  ].join("\n");
  const stats = computeStats(parseChat(raw).messages);

  const joReply = stats.replies.find((reply) => reply.name === "Jo");
  assert.equal(joReply?.medianSeconds, 240);
  assert.equal(stats.streakDays, 3);
  assert.equal(stats.hourCounts?.[22], 2);
  assert.equal(stats.hourCounts?.[9], 2);
  assert.equal(stats.dayCounts?.["2026-12-17"], 2);
  assert.equal(stats.topEmojis?.find((entry) => entry.name === "Jo")?.emojis[0], "😂");
  assert.equal(stats.topWords?.find((entry) => entry.name === "Jo")?.words[0], "coffee");
});

test("normalizes quote punctuation and emoji for comparison", () => {
  assert.equal(normalizeForQuote("“My person 😌!”"), normalizeForQuote("my person 😌"));
  assert.equal(normalizeForQuote("I'm on it — something proper."), "i m on it something proper");
});

test("sample report receipts are all verified against the sample chat", () => {
  const parsed = parseChat(SAMPLE_CHAT_TEXT);
  const receipts = verifyReceipts(
    SAMPLE_REPORT.report.receipts.map((receipt) => ({
      messageId: receipt.messageId,
      speaker: receipt.speaker,
      quote: receipt.quote,
      happened: receipt.happened,
      read: receipt.read,
    })),
    parsed.messages,
  );

  assert.equal(receipts.length, SAMPLE_REPORT.report.receipts.length);
  assert.ok(receipts.every((receipt) => receipt.verified && receipt.quote.length > 0));
});

test("quote verification repairs a wrong message id and rejects invented lines", () => {
  const parsed = parseChat(SAMPLE_CHAT_TEXT);

  const moved = verifyReceipts(
    [
      {
        messageId: "M0001",
        speaker: "Ada",
        quote: "book it and I'll sort the next one, deal?",
        happened: "Something visible happened here.",
        read: "Something useful is read here.",
      },
    ],
    parsed.messages,
  )[0];
  assert.equal(moved.verified, true);
  assert.equal(moved.messageId, "M0008");
  assert.equal(moved.speaker, "Tomi");

  const fallback = verifyReceipts(
    [
      {
        messageId: "M0005",
        speaker: "Tomi",
        quote: "a totally invented line",
        happened: "Something visible happened here.",
        read: "Something useful is read here.",
      },
    ],
    parsed.messages,
  )[0];
  assert.equal(fallback.verified, true);
  assert.equal(fallback.quote, "my person 😌");
  assert.equal(fallback.messageId, "M0005");

  const missing = verifyReceipts(
    [
      {
        messageId: "M9999",
        speaker: "Tomi",
        quote: "not in the chat at all",
        happened: "Something visible happened here.",
        read: "Something useful is read here.",
      },
    ],
    parsed.messages,
  )[0];
  assert.equal(missing.verified, false);
  assert.equal(missing.quote, "");
  assert.equal(missing.messageId, "");
});
