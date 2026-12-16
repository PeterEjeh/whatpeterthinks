import type { ZodType } from "zod";

export const DEFAULT_AI_BASE_URL = "https://ark.ap-southeast.bytepluses.com/api/v3";
export const DEFAULT_AI_MODEL = "dola-seed-2-1-turbo-260628";

export type AiErrorCode =
  | "RATE_LIMIT"
  | "PROVIDER_UNAVAILABLE"
  | "MODEL_NOT_FOUND"
  | "AUTH"
  | "BAD_REQUEST"
  | "NETWORK"
  | "TIMEOUT"
  | "EMPTY_RESPONSE"
  | "INVALID_OUTPUT"
  | "UNKNOWN";

export class MissingAiKeyError extends Error {
  constructor() {
    super("Live analysis needs an AI key.");
    this.name = "MissingAiKeyError";
  }
}

export class AiProviderError extends Error {
  status: number;
  code: AiErrorCode;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status = 0,
    code: AiErrorCode = "UNKNOWN",
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "AiProviderError";
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function getApiKey(): string | null {
  const key = process.env.ARK_API_KEY || process.env.AI_API_KEY;
  return key && key.trim() ? key.trim() : null;
}

export function hasAiKey(): boolean {
  return Boolean(getApiKey());
}

interface ChatOptions {
  system: string;
  user: string;
  maxTokens: number;
  temperature: number;
  model?: string;
}

const MAX_FETCH_ATTEMPTS = 4;
const MAX_FALLBACK_MODELS = 5;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function modelCandidates(explicitModel?: string): string[] {
  const primary = (explicitModel || process.env.AI_MODEL || DEFAULT_AI_MODEL).trim();
  const configuredFallbacks =
    process.env.AI_MODEL_FALLBACKS?.trim() || process.env.AI_MODEL_FALLBACK || "";
  const fallbacks = configuredFallbacks
    .split(",")
    .map((model) => model.trim())
    .filter((model, index, models) => model && model !== primary && models.indexOf(model) === index)
    .slice(0, MAX_FALLBACK_MODELS);
  return [primary, ...fallbacks];
}

function retryBaseMs(): number {
  const configured = Number(process.env.AI_RETRY_BASE_MS);
  return Number.isFinite(configured) && configured > 0 ? configured : 2500;
}

function retryDelayMs(attempt: number, retryAfterSeconds?: number): number {
  if (retryAfterSeconds && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, 30_000);
  }
  const base = retryBaseMs();
  const backoff = Math.min(base * 2 ** (attempt - 1), 15_000);
  const jitter = base > 20 ? Math.floor(Math.random() * Math.min(base / 2, 750)) : 0;
  return backoff + jitter;
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value.trim());
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : undefined;
}

function statusError(response: Response): AiProviderError {
  const { status } = response;
  const retryAfterSeconds = parseRetryAfter(response.headers.get("retry-after"));

  if (status === 429) {
    return new AiProviderError(
      "The AI provider's limit was reached.",
      status,
      "RATE_LIMIT",
      retryAfterSeconds,
    );
  }
  if (status === 404) {
    return new AiProviderError("The AI model was not found.", status, "MODEL_NOT_FOUND");
  }
  if (status === 401 || status === 403) {
    return new AiProviderError(
      "The AI provider rejected the API key.",
      status,
      "AUTH",
    );
  }
  if (status >= 500) {
    return new AiProviderError(
      "The AI provider is busy or unavailable.",
      status,
      "PROVIDER_UNAVAILABLE",
      retryAfterSeconds,
    );
  }
  return new AiProviderError("The AI provider refused the request.", status, "BAD_REQUEST");
}

export function extractJsonObject(raw: string): unknown {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

  try {
    return JSON.parse(text);
  } catch {
    // Find the first balanced object in case prose surrounds the JSON.
  }

  for (let start = text.indexOf("{"); start !== -1; start = text.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = start; index < text.length; index += 1) {
      const char = text[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === '"') inString = false;
        continue;
      }
      if (char === '"') {
        inString = true;
        continue;
      }
      if (char === "{") depth += 1;
      if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(start, index + 1));
          } catch {
            break;
          }
        }
      }
    }
  }

  throw new Error("The model did not return valid JSON.");
}

async function fetchCompletion(
  options: ChatOptions,
  useJsonMode: boolean,
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new MissingAiKeyError();

  const baseUrl = (process.env.AI_BASE_URL || DEFAULT_AI_BASE_URL).replace(/\/+$/, "");
  const models = modelCandidates(options.model);
  const maxAttempts = Math.max(MAX_FETCH_ATTEMPTS, models.length);
  let modelIndex = 0;
  let lastError: AiProviderError | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const model = models[modelIndex];
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: "system", content: options.system },
        { role: "user", content: options.user },
      ],
      temperature: options.temperature,
      max_tokens: options.maxTokens,
    };
    if (useJsonMode) body.response_format = { type: "json_object" };

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(150_000),
        cache: "no-store",
      });
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      lastError = new AiProviderError(
        timedOut
          ? "The AI provider took too long to answer."
          : "The AI provider could not be reached.",
        0,
        timedOut ? "TIMEOUT" : "NETWORK",
      );
      if (attempt < maxAttempts) {
        await sleep(retryDelayMs(attempt));
        continue;
      }
      throw lastError;
    }

    if (response.ok) {
      let data: { choices?: { message?: { content?: string | null } }[] };
      try {
        data = (await response.json()) as typeof data;
      } catch {
        lastError = new AiProviderError(
          "The AI provider returned an unreadable answer.",
          0,
          "EMPTY_RESPONSE",
        );
        if (attempt < maxAttempts) {
          await sleep(retryDelayMs(attempt));
          continue;
        }
        throw lastError;
      }

      const content = data.choices?.[0]?.message?.content;
      if (content && content.trim()) return content;

      lastError = new AiProviderError(
        "The AI provider returned an empty answer.",
        0,
        "EMPTY_RESPONSE",
      );
      if (attempt < maxAttempts) {
        await sleep(retryDelayMs(attempt));
        continue;
      }
      throw lastError;
    }

    const errorText = await response.text().catch(() => "");

    if (response.status === 400 && useJsonMode && /response_format/i.test(errorText)) {
      return fetchCompletion(options, false);
    }

    lastError = statusError(response);

    // If the chosen model is missing, rate limited or down, try the fallback at once.
    if (
      (response.status === 404 || response.status === 429 || response.status >= 500) &&
      modelIndex < models.length - 1
    ) {
      modelIndex += 1;
      continue;
    }

    if (
      (response.status === 429 || response.status >= 500) &&
      attempt < maxAttempts
    ) {
      await sleep(retryDelayMs(attempt, lastError.retryAfterSeconds));
      continue;
    }

    throw lastError;
  }

  throw lastError ?? new AiProviderError("The AI provider failed.");
}

interface StructuredOptions<T> extends ChatOptions {
  schema: ZodType<T>;
}

export async function generateStructured<T>({
  schema,
  ...options
}: StructuredOptions<T>): Promise<T> {
  let user = options.user;
  let lastIssue = "";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await fetchCompletion({ ...options, user }, true);
    try {
      const parsed = extractJsonObject(raw);
      const result = schema.safeParse(parsed);
      if (result.success) return result.data;
      lastIssue = result.error.issues
        .slice(0, 6)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ");
    } catch (error) {
      lastIssue = error instanceof Error ? error.message : "Invalid JSON.";
    }

    user = `${options.user}\n\nYour previous answer was rejected: ${lastIssue}\nReturn one corrected JSON object that follows every rule. No markdown fences, no commentary.`;
  }

  throw new AiProviderError(
    "The AI provider could not produce a valid report.",
    0,
    "INVALID_OUTPUT",
  );
}
