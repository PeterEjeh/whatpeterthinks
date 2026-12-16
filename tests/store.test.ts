import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  ReportStorageError,
  createReport,
  deleteReport,
  getOrCreateShareToken,
  getReportById,
  getReportByShareToken,
  revokeShareToken,
} from "../lib/reports/store";
import type { PublicReport } from "../lib/types";

function readBody(request: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
    });
    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function reportInput(): Omit<PublicReport, "id" | "createdAt"> {
  return {
    chatType: "friend",
    userName: "Ada",
    participants: ["Ada", "Tomi"],
    stats: null,
    report: {
      title: "Test title",
      deck: "Test deck",
      inside: ["First chapter.", "Second chapter.", "Third chapter."],
      opening: ["Opening line."],
      receipts: [],
      sections: [],
      mirror: { heading: "Mirror", body: ["Mirror body."], hardTruth: "Hard truth." },
      counterRead: { heading: "Counter", body: ["Counter body."], whatWouldConfirmIt: "Watch." },
      nextMove: {
        headline: "Next",
        body: "Body.",
        tryThis: "Try this.",
        dontSend: "Do not send.",
        watchFor: "Watch for.",
      },
      closing: "Closing line.",
    },
  };
}

const ENV_KEYS = [
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_URL",
  "KV_REST_API_TOKEN",
  "VERCEL",
] as const;

function clearEnv() {
  for (const key of ENV_KEYS) delete process.env[key];
}

test("stores, shares, revokes and deletes reports through Upstash Redis", async () => {
  const data = new Map<string, string>();
  const seenAuth: (string | undefined)[] = [];

  const server = http.createServer(async (request, response) => {
    seenAuth.push(request.headers.authorization);
    if (request.url !== "/pipeline" || request.headers.authorization !== "Bearer test-token") {
      response.writeHead(401, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }
    const commands = JSON.parse(await readBody(request)) as (string | number)[][];
    const replies = commands.map(([command, ...args]) => {
      const name = String(command).toUpperCase();
      const key = String(args[0]);
      if (name === "GET") return { result: data.get(key) ?? null };
      if (name === "SET") {
        data.set(key, String(args[1]));
        return { result: "OK" };
      }
      if (name === "DEL") return { result: data.delete(key) ? 1 : 0 };
      return { error: "unknown command" };
    });
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(replies));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;

  clearEnv();
  process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${port}`;
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";

  try {
    const { report, ownerKey } = await createReport(reportInput());
    assert.match(report.id, /^[0-9a-f-]{36}$/);
    assert.ok(ownerKey.length >= 40);
    assert.equal(data.size, 1);

    const loaded = await getReportById(report.id);
    assert.equal(loaded?.report.title, "Test title");
    assert.equal("ownerKeyHash" in (loaded ?? {}), false);
    assert.equal("shareToken" in (loaded ?? {}), false);

    assert.equal(await getReportByShareToken("not-a-real-token-000000000000"), null);
    assert.equal(await getOrCreateShareToken(report.id, "wrong-key"), null);

    const token = await getOrCreateShareToken(report.id, ownerKey);
    assert.ok(token && token.length >= 20);
    assert.equal(data.size, 2);

    const shared = await getReportByShareToken(token);
    assert.equal(shared?.id, report.id);

    assert.equal(await revokeShareToken(report.id, ownerKey), true);
    assert.equal(await getReportByShareToken(token), null);
    assert.equal(data.size, 1);

    const secondToken = await getOrCreateShareToken(report.id, ownerKey);
    assert.ok(secondToken);
    assert.equal(await deleteReport(report.id, "wrong-key"), false);
    assert.equal(await deleteReport(report.id, ownerKey), true);
    assert.equal(await getReportById(report.id), null);
    assert.equal(await getReportByShareToken(secondToken), null);
    assert.equal(data.size, 0);

    assert.ok(seenAuth.length > 0 && seenAuth.every((value) => value === "Bearer test-token"));
  } finally {
    clearEnv();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("reports a storage setup error on Vercel when Redis is not configured", async () => {
  clearEnv();
  process.env.VERCEL = "1";
  try {
    await assert.rejects(
      () => createReport(reportInput()),
      (error: unknown) =>
        error instanceof ReportStorageError &&
        error.message.includes("UPSTASH_REDIS_REST_URL"),
    );
  } finally {
    clearEnv();
  }
});
