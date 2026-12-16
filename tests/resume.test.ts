import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { AiProviderError, generateReport } from "../lib/ai/analyze";
import { SAMPLE_CHAT_TEXT } from "../lib/sample-chat";
import { SAMPLE_REPORT } from "../lib/sample";

const mockDossier = {
  cast: [
    {
      name: "Ada",
      role: "The planner who keeps the connection moving.",
      blindSpot: "Makes herself smaller so the almost-relationship takes less space.",
      evidenceIds: ["M0008", "M0020"],
    },
    {
      name: "Tomi",
      role: "The warm one who stays at the edge of effort.",
      blindSpot: "Confuses a warm intention with a real arrangement.",
      evidenceIds: ["M0005", "M0026"],
    },
  ],
  corePattern:
    "Tomi provides warmth while Ada turns it into logistics, and the cycle repeats without a confirmed next plan.",
  userRole: "Ada asks once, then waits, then makes it easy for him to promise again.",
  usersBlindSpot: "She treats patience as proof that she is not asking for too much.",
  otherSide:
    "Tomi is warm and attentive, asks about her job, and does not turn promises into confirmed plans.",
  turningPoints: [
    { messageId: "M0026", whatChanged: "Tomi cancels Saturday after promising a time." },
  ],
  counterEvidence: ["Work may genuinely be chaotic, and Tomi does ask about Ada's job."],
  missingContext: ["We cannot know what Tomi does outside this chat."],
  receiptCandidates: [
    {
      messageId: "M0008",
      speaker: "Tomi",
      quote: "book it and I'll sort the next one, deal?",
      note: "He gets credit for a future plan.",
    },
    {
      messageId: "M0020",
      speaker: "Ada",
      quote: "that's sweet. I just don't want to be the only one with a calendar",
      note: "Ada names the imbalance.",
    },
    {
      messageId: "M0026",
      speaker: "Tomi",
      quote: "I'm the worst. work thing blew up. can I get a rain check?",
      note: "Tomi cancels late.",
    },
  ],
  safetyConcern: false,
};

const ENV_KEYS = [
  "ARK_API_KEY",
  "AI_BASE_URL",
  "AI_MODEL",
  "AI_MODEL_FAST",
  "AI_MODEL_WRITER",
  "AI_MODEL_FALLBACK",
  "AI_RETRY_BASE_MS",
] as const;

test("a retry after a provider failure reuses the finished dossier without new AI calls", async () => {
  let dossierCalls = 0;
  let failWriter = true;
  const writerPrompts: string[] = [];

  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      const parsed = JSON.parse(body) as {
        messages: { role: string; content: string }[];
      };
      const system = parsed.messages.find((message) => message.role === "system")?.content ?? "";
      const user = parsed.messages.find((message) => message.role === "user")?.content ?? "";

      if (system.includes("private case dossier")) {
        dossierCalls += 1;
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(
          JSON.stringify({ choices: [{ message: { content: JSON.stringify(mockDossier) } }] }),
        );
        return;
      }

      writerPrompts.push(user);
      if (failWriter) {
        response.writeHead(503, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ error: { message: "busy" } }));
        return;
      }

      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify(SAMPLE_REPORT.report) } }],
        }),
      );
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;

  for (const key of ENV_KEYS) delete process.env[key];
  process.env.ARK_API_KEY = "test-key";
  process.env.AI_BASE_URL = `http://127.0.0.1:${port}/v1`;
  process.env.AI_MODEL = "mock-model";
  process.env.AI_RETRY_BASE_MS = "1";

  const input = {
    rawText: SAMPLE_CHAT_TEXT,
    chatType: "partner" as const,
    nameMap: {},
    userSpeaker: "Ada",
    tone: "auto" as const,
    context: "resume check",
  };

  try {
    await assert.rejects(
      () => generateReport(input),
      (error: unknown) =>
        error instanceof AiProviderError && error.code === "PROVIDER_UNAVAILABLE",
    );

    assert.equal(dossierCalls, 1);
    assert.equal(writerPrompts.length, 4);
    assert.ok(writerPrompts[0].includes("VERIFIED RECEIPT CANDIDATES"));
    assert.ok(!writerPrompts[0].includes("FULL TRANSCRIPT"));

    failWriter = false;
    const generated = await generateReport(input);

    assert.equal(dossierCalls, 1);
    assert.equal(writerPrompts.length, 5);
    assert.ok(generated.report.receipts.some((receipt) => receipt.verified));
  } finally {
    for (const key of ENV_KEYS) delete process.env[key];
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
