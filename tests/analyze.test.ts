import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { generateReport } from "../lib/ai/analyze";
import { SAMPLE_CHAT_TEXT } from "../lib/sample-chat";
import { SAMPLE_REPORT } from "../lib/sample";
import { buildSpeakerCodes, formatSpeakerKey, formatTranscript } from "../lib/ai/transcript";
import type { ParsedMessage } from "../lib/types";

test("compresses repeated transcript content without dropping message IDs or timestamps", () => {
  const messages: ParsedMessage[] = [
    {
      id: "M0001",
      speaker: "Ada",
      text: "I will be there at seven, and I have already booked the table.",
      timestamp: "2026-12-16 18:00",
      dateMs: 1,
    },
    {
      id: "M0002",
      speaker: "Ada",
      text: "I will be there at seven, and I have already booked the table.",
      timestamp: "2026-12-16 18:01",
      dateMs: 2,
    },
    {
      id: "M0003",
      speaker: "Tomi",
      text: "See you then.",
      timestamp: "2026-12-16 18:02",
      dateMs: 3,
    },
    {
      id: "M0004",
      speaker: "Ada",
      text: "I will be there at seven, and I have already booked the table.",
      timestamp: "2026-12-16 18:03",
      dateMs: 4,
    },
  ];
  const speakerCodes = buildSpeakerCodes(["Ada", "Tomi"]);
  const transcript = formatTranscript(messages, speakerCodes);
  const originalTranscript = messages
    .map(
      (message) =>
        `[${message.id}] ${message.timestamp} ${message.speaker}: ${message.text}`,
    )
    .join("\n");

  assert.equal(formatSpeakerKey(speakerCodes), '{"S1":"Ada","S2":"Tomi"}');
  assert.match(transcript, /\[M0001@2026-12-16 18:00,M0002@2026-12-16 18:01\] S1 x2:/);
  assert.match(transcript, /\[M0003@2026-12-16 18:02\] S2: See you then\./);
  assert.match(transcript, /\[M0004@2026-12-16 18:03\] S1: \[same exact text as M0001\]/);
  assert.equal(
    transcript.split("I will be there at seven, and I have already booked the table.").length - 1,
    1,
  );
  assert.ok(transcript.length < originalTranscript.length * 0.75);
});

test("generateReport runs dossier + writer calls, verifies receipts and returns report data", async () => {
  const dossier = {
    cast: [
      {
        name: "Ada",
        role: "The planner who keeps the connection moving.",
        blindSpot: "Makes herself smaller so the almost-relationship takes less space.",
        evidenceIds: ["M0006", "M0020"],
      },
      {
        name: "Tomi",
        role: "The warm one who stays at the edge of effort.",
        blindSpot: "Confuses a warm intention with a real arrangement.",
        evidenceIds: ["M0008", "M0028"],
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
      { messageId: "M0005", speaker: "Tomi", quote: "my person 😌", note: "Warm label after Ada books." },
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
    ],
    safetyConcern: false,
  };

  const writerReport = {
    title: SAMPLE_REPORT.report.title,
    deck: "The warmth is real. So is the empty calendar.",
    inside: [
      'The "my person" era—and who actually booked the table',
      "A calendar full of almost-plans",
      'When "next week" has to become a real date',
    ],
    opening: [
      "Ada, I have good news and I have a calendar. Tomi likes you, and the calendar is blank, which is the whole problem.",
    ],
    receipts: SAMPLE_REPORT.report.receipts.slice(0, 3).map((receipt) => ({
      messageId: receipt.messageId,
      speaker: receipt.speaker,
      quote: receipt.quote,
      happened: receipt.happened,
      read: receipt.read,
    })),
    sections: [
      {
        kicker: "WHAT I SEE",
        heading: "You are managing the waiting.",
        paragraphs: [
          "There is a version of this story where you are too much. I do not see her. You ask once, you wait three days, and you keep the door open for him.",
        ],
      },
    ],
    mirror: {
      heading: "Stop auditioning for easy.",
      body: [
        "You told him you did not want to bring up the new job until you had a plan, which makes your hard week wait for his calendar.",
      ],
      hardTruth: "You are hoping being easy to love makes you easy to plan.",
    },
    counterRead: {
      heading: "Maybe work is eating him alive.",
      body: [
        "Work blew up twice, and he told you instead of vanishing, which is a real mark in his favour.",
      ],
      whatWouldConfirmIt: "He names a day, a time, and a place without you asking twice.",
    },
    nextMove: {
      headline: "Let the promise have a date on it.",
      body: "Do not remind him again. Let the last message be his to keep and answer warmly when he writes.",
      tryThis: "Okay, I'm holding next week open. You pick the day and I'll show up.",
      dontSend:
        "A paragraph listing every date he cancelled, which would hand him the job of deciding whether you can be upset.",
      watchFor: "He comes back with a day and a time, then turns up.",
    },
    closing:
      "Ada, you are not hard to plan. You have just been planning around someone who has not decided to. Give his last sentence a deadline.",
  };

  const requests: string[] = [];
  const models: string[] = [];
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => {
      const parsed = JSON.parse(body) as {
        model: string;
        messages: { role: string; content: string }[];
      };
      const system = parsed.messages.find((message) => message.role === "system")?.content ?? "";
      requests.push(system);
      models.push(parsed.model);
      const content = system.includes("private case dossier") ? dossier : writerReport;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  process.env.ARK_API_KEY = "test-key";
  process.env.AI_BASE_URL = `http://127.0.0.1:${port}/v1`;
  process.env.AI_MODEL = "mock-model";
  process.env.AI_MODEL_FAST = "mock-fast";
  process.env.AI_MODEL_WRITER = "mock-writer";
  process.env.AI_MODEL_FALLBACK = "mock-fallback";

  try {
    const stages: string[] = [];
    const generated = await generateReport(
      {
        rawText: SAMPLE_CHAT_TEXT,
        chatType: "partner",
        nameMap: {},
        userSpeaker: "Ada",
        tone: "auto",
        context: "We met at work.",
      },
      (stage) => {
        stages.push(stage);
      },
    );

    assert.equal(generated.userName, "Ada");
    assert.equal(generated.stats?.totalMessages, 28);
    assert.equal(generated.report.inside.length, 3);
    assert.equal(generated.report.receipts.length, 3);
    assert.ok(generated.report.receipts.every((receipt) => receipt.verified));
    assert.deepEqual(stages, ["read", "dossier", "write", "check"]);
    assert.equal(requests.length, 2);
    assert.ok(requests[0].includes("private case dossier"));
    assert.ok(requests[1].includes("You are Peter"));
    assert.deepEqual(models, ["mock-fast", "mock-writer"]);
  } finally {
    delete process.env.ARK_API_KEY;
    delete process.env.AI_BASE_URL;
    delete process.env.AI_MODEL;
    delete process.env.AI_MODEL_FAST;
    delete process.env.AI_MODEL_WRITER;
    delete process.env.AI_MODEL_FALLBACK;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
