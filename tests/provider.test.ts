import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { z } from "zod";
import { AiProviderError, generateStructured } from "../lib/ai/provider";

const schema = z.object({ ok: z.boolean() });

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

async function listen(
  handler: (request: http.IncomingMessage, response: http.ServerResponse) => void,
): Promise<{ server: http.Server; baseUrl: string }> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return { server, baseUrl: `http://127.0.0.1:${port}/v1` };
}

function close(server: http.Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()));
}

const ENV_KEYS = [
  "ARK_API_KEY",
  "AI_BASE_URL",
  "AI_MODEL",
  "AI_MODEL_FALLBACK",
  "AI_MODEL_FALLBACKS",
  "AI_RETRY_BASE_MS",
] as const;

function clearEnv() {
  for (const key of ENV_KEYS) delete process.env[key];
}

function useEnv(baseUrl: string) {
  clearEnv();
  process.env.ARK_API_KEY = "test-key";
  process.env.AI_BASE_URL = baseUrl;
  process.env.AI_MODEL = "primary-model";
  process.env.AI_MODEL_FALLBACK = "fallback-model";
  process.env.AI_RETRY_BASE_MS = "1";
}

test("switches to the fallback model when the first model returns 503", async () => {
  const receivedModels: string[] = [];
  const { server, baseUrl } = await listen(async (request, response) => {
    const parsed = JSON.parse(await readBody(request)) as { model: string };
    receivedModels.push(parsed.model);
    if (parsed.model === "primary-model") {
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: { message: "busy" } }));
      return;
    }
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
  });

  useEnv(baseUrl);
  try {
    const result = await generateStructured({
      schema,
      system: "system",
      user: "user",
      maxTokens: 50,
      temperature: 0,
    });
    assert.deepEqual(result, { ok: true });
    assert.deepEqual(receivedModels, ["primary-model", "fallback-model"]);
  } finally {
    clearEnv();
    await close(server);
  }
});

test("tries up to five configured fallback models in order", async () => {
  const receivedModels: string[] = [];
  const { server, baseUrl } = await listen(async (request, response) => {
    const parsed = JSON.parse(await readBody(request)) as { model: string };
    receivedModels.push(parsed.model);
    if (parsed.model !== "fallback-five") {
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: { message: "busy" } }));
      return;
    }
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
  });

  useEnv(baseUrl);
  process.env.AI_MODEL_FALLBACKS =
    "primary-model, fallback-one, fallback-two, fallback-three, fallback-four, fallback-five, ignored-six";
  try {
    const result = await generateStructured({
      schema,
      system: "system",
      user: "user",
      maxTokens: 50,
      temperature: 0,
    });
    assert.deepEqual(result, { ok: true });
    assert.deepEqual(receivedModels, [
      "primary-model",
      "fallback-one",
      "fallback-two",
      "fallback-three",
      "fallback-four",
      "fallback-five",
    ]);
  } finally {
    clearEnv();
    await close(server);
  }
});

test("reports a rate limit after retries and fallback fail", async () => {
  const receivedModels: string[] = [];
  const { server, baseUrl } = await listen(async (request, response) => {
    const parsed = JSON.parse(await readBody(request)) as { model: string };
    receivedModels.push(parsed.model);
    response.writeHead(429, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: { message: "rate limited" } }));
  });

  useEnv(baseUrl);
  try {
    await assert.rejects(
      () =>
        generateStructured({
          schema,
          system: "system",
          user: "user",
          maxTokens: 50,
          temperature: 0,
        }),
      (error: unknown) =>
        error instanceof AiProviderError &&
        error.code === "RATE_LIMIT" &&
        error.status === 429,
    );
    assert.deepEqual(receivedModels, [
      "primary-model",
      "fallback-model",
      "fallback-model",
      "fallback-model",
    ]);
  } finally {
    clearEnv();
    await close(server);
  }
});

test("does not retry when the API key is rejected", async () => {
  const receivedModels: string[] = [];
  const { server, baseUrl } = await listen(async (request, response) => {
    const parsed = JSON.parse(await readBody(request)) as { model: string };
    receivedModels.push(parsed.model);
    response.writeHead(401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: { message: "bad key" } }));
  });

  useEnv(baseUrl);
  try {
    await assert.rejects(
      () =>
        generateStructured({
          schema,
          system: "system",
          user: "user",
          maxTokens: 50,
          temperature: 0,
        }),
      (error: unknown) => error instanceof AiProviderError && error.code === "AUTH",
    );
    assert.deepEqual(receivedModels, ["primary-model"]);
  } finally {
    clearEnv();
    await close(server);
  }
});
