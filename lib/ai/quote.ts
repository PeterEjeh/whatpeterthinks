import type { ParsedMessage, Receipt } from "@/lib/types";

export interface WriterReceipt {
  messageId: string;
  speaker: string;
  quote: string;
  happened: string;
  read: string;
}

export function normalizeForQuote(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[^\p{L}\p{N}\p{Extended_Pictographic}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function clipQuote(text: string, limit = 300): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function verifyReceipts(
  receipts: WriterReceipt[],
  messages: ParsedMessage[],
): Receipt[] {
  const byId = new Map(messages.map((message) => [message.id, message]));
  const normalisedMessages = messages.map((message) => ({
    message,
    normalised: normalizeForQuote(message.text),
  }));

  return receipts.map((receipt) => {
    const wanted = normalizeForQuote(receipt.quote);

    if (wanted.length >= 2) {
      const direct = byId.get(receipt.messageId);
      if (direct && normalizeForQuote(direct.text).includes(wanted)) {
        return {
          messageId: direct.id,
          speaker: direct.speaker,
          quote: clipQuote(receipt.quote.replace(/^["“”']|["“”']$/g, "")),
          happened: receipt.happened,
          read: receipt.read,
          verified: true,
        };
      }

      const found = normalisedMessages.find((item) => item.normalised.includes(wanted));
      if (found) {
        return {
          messageId: found.message.id,
          speaker: found.message.speaker,
          quote: clipQuote(receipt.quote.replace(/^["“”']|["“”']$/g, "")),
          happened: receipt.happened,
          read: receipt.read,
          verified: true,
        };
      }
    }

    const direct = byId.get(receipt.messageId);
    if (direct) {
      return {
        messageId: direct.id,
        speaker: direct.speaker,
        quote: clipQuote(direct.text),
        happened: receipt.happened,
        read: receipt.read,
        verified: true,
      };
    }

    return {
      messageId: "",
      speaker: receipt.speaker.trim() || "From the chat",
      quote: "",
      happened: receipt.happened,
      read: receipt.read,
      verified: false,
    };
  });
}
