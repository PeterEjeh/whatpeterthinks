import type { ParsedMessage } from "@/lib/types";

export type SpeakerCodes = ReadonlyMap<string, string>;

export function buildSpeakerCodes(speakers: string[]): SpeakerCodes {
  return new Map(speakers.map((speaker, index) => [speaker, `S${index + 1}`]));
}

export function formatSpeakerKey(speakerCodes: SpeakerCodes): string {
  return JSON.stringify(
    Object.fromEntries([...speakerCodes].map(([speaker, code]) => [code, speaker])),
  );
}

function messageTag(message: ParsedMessage): string {
  return `${message.id}${message.timestamp ? `@${message.timestamp}` : ""}`;
}

function messageText(message: ParsedMessage): string {
  const text =
    message.text.length > 4_000
      ? `${message.text.slice(0, 4_000)} …[shortened]`
      : message.text;
  return text.replace(/\s*\n+\s*/g, " / ");
}

export function formatMessage(message: ParsedMessage, speakerCodes: SpeakerCodes): string {
  return `[${messageTag(message)}] ${speakerCodes.get(message.speaker) ?? message.speaker}: ${messageText(message)}`;
}

export function formatMessageReference(
  message: ParsedMessage,
  speakerCodes: SpeakerCodes,
  firstMessageId: string,
): string {
  const speakerCode = speakerCodes.get(message.speaker) ?? message.speaker;
  return `[${messageTag(message)}] ${speakerCode}: [same exact text as ${firstMessageId}]`;
}

export function transcriptContentKey(message: ParsedMessage): string {
  return `${message.speaker}\0${message.text}`;
}

export function formatTranscript(
  messages: ParsedMessage[],
  speakerCodes: SpeakerCodes,
): string {
  const lines: string[] = [];
  const firstMessageForText = new Map<string, string>();

  for (let index = 0; index < messages.length; ) {
    const first = messages[index];
    let end = index + 1;
    while (
      end < messages.length &&
      messages[end].speaker === first.speaker &&
      messages[end].text === first.text
    ) {
      end += 1;
    }

    const run = messages.slice(index, end);
    const speakerCode = speakerCodes.get(first.speaker) ?? first.speaker;
    const tags = run.map(messageTag).join(",");
    const contentKey = transcriptContentKey(first);
    const firstMessageId = firstMessageForText.get(contentKey);
    const repeated = firstMessageId
      ? `[same exact text as ${firstMessageId}]`
      : messageText(first);
    if (!firstMessageId) firstMessageForText.set(contentKey, first.id);

    lines.push(
      `[${tags}] ${speakerCode}${run.length > 1 ? ` x${run.length}` : ""}: ${repeated}`,
    );
    index = end;
  }

  return lines.join("\n");
}
