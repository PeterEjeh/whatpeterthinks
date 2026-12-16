import { NextResponse } from "next/server";
import {
  AiProviderError,
  ChatInputError,
  MissingAiKeyError,
  generateReport,
} from "@/lib/ai/analyze";
import { hasAiKey } from "@/lib/ai/provider";
import { MAX_CHAT_CHARS } from "@/lib/chat/parse";
import { ReportStorageError, createReport } from "@/lib/reports/store";
import { CHAT_TYPES, TONE_OPTIONS, type ChatType, type Tone } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

interface ReportRequest {
  rawText?: unknown;
  chatType?: unknown;
  nameMap?: unknown;
  userSpeaker?: unknown;
  tone?: unknown;
  context?: unknown;
}

function providerErrorMessage(error: AiProviderError): string {
  const kept = "Finished reading steps are kept for 30 minutes, so Try again does not start over.";

  switch (error.code) {
    case "RATE_LIMIT":
      return `The AI provider's limit was reached. Wait about a minute, then press Try again. ${kept}`;
    case "PROVIDER_UNAVAILABLE":
      return `The AI provider is busy right now. Wait about a minute, then press Try again. ${kept}`;
    case "MODEL_NOT_FOUND":
      return "The model name was not found. Check AI_MODEL, AI_MODEL_FAST and AI_MODEL_WRITER in .env.local, then restart the app.";
    case "AUTH":
      return "The AI provider rejected the API key. Check ARK_API_KEY in .env.local, then restart the app.";
    case "TIMEOUT":
      return `The AI provider took too long to answer. Press Try again. ${kept}`;
    case "INVALID_OUTPUT":
      return `The model returned an answer Peter could not use. Press Try again. ${kept}`;
    case "NETWORK":
      return "The app could not reach the AI provider. Check your connection, then press Try again.";
    default:
      return `The AI provider could not finish this report. Wait a moment, then press Try again. ${kept}`;
  }
}

export async function POST(request: Request) {
  if (!hasAiKey()) {
    return NextResponse.json(
      {
        code: "NO_AI_KEY",
        error:
          "Live analysis needs an AI key. Add ARK_API_KEY to .env.local, restart the app, then try again.",
      },
      { status: 503 },
    );
  }

  let body: ReportRequest;
  try {
    body = (await request.json()) as ReportRequest;
  } catch {
    return NextResponse.json({ error: "Send the report request as JSON." }, { status: 400 });
  }

  if (typeof body.rawText !== "string" || !body.rawText.trim()) {
    return NextResponse.json({ error: "Add a chat before asking Peter." }, { status: 400 });
  }
  if (body.rawText.length > MAX_CHAT_CHARS) {
    return NextResponse.json(
      { error: "This chat is over the 2 MB text limit. Export a shorter date range." },
      { status: 400 },
    );
  }

  const chatType = CHAT_TYPES.find((item) => item.value === body.chatType)?.value;
  if (!chatType) {
    return NextResponse.json({ error: "Choose a chat type." }, { status: 400 });
  }
  const tone = TONE_OPTIONS.find((item) => item.value === body.tone)?.value;
  if (!tone) {
    return NextResponse.json({ error: "Choose a tone." }, { status: 400 });
  }
  if (typeof body.userSpeaker !== "string" || !body.userSpeaker.trim()) {
    return NextResponse.json({ error: "Choose which person is you." }, { status: 400 });
  }

  const context = typeof body.context === "string" ? body.context.slice(0, 800) : "";
  const nameMap: Record<string, string> = {};
  if (body.nameMap && typeof body.nameMap === "object" && !Array.isArray(body.nameMap)) {
    for (const [key, value] of Object.entries(body.nameMap as Record<string, unknown>)) {
      if (typeof value === "string" && key.length <= 80) {
        nameMap[key] = value.slice(0, 60);
      }
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: Record<string, unknown>) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          closed = true;
        }
      };

      try {
        const generated = await generateReport(
          {
            rawText: body.rawText as string,
            chatType: chatType as ChatType,
            tone: tone as Tone,
            nameMap,
            userSpeaker: body.userSpeaker as string,
            context,
          },
          (stage, message) => send({ type: "stage", stage, message }),
        );

        send({ type: "stage", stage: "saved", message: "Closing the file." });
        const { report, ownerKey } = await createReport(generated);
        send({ type: "done", id: report.id, ownerKey });
      } catch (error) {
        console.error(
          "[reports] generation failed:",
          error instanceof Error
            ? `${error.name}: ${error.message}${error instanceof AiProviderError ? ` (${error.status}/${error.code})` : ""}`
            : "unknown error",
        );
        let message = "Peter could not finish this report. Try again in a moment.";
        if (error instanceof ChatInputError) message = error.message;
        else if (error instanceof ReportStorageError) message = error.message;
        else if (error instanceof MissingAiKeyError) {
          message =
            "Live analysis needs an AI key. Add ARK_API_KEY to .env.local, restart the app, then try again.";
        } else if (error instanceof AiProviderError) {
          message = providerErrorMessage(error);
        }
        send({ type: "error", message });
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {
          // The browser may already have disconnected.
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
