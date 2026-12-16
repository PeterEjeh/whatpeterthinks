import crypto from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { PublicReport } from "@/lib/types";

interface StoredReport extends PublicReport {
  ownerKeyHash: string;
  shareToken: string | null;
}

const REPORTS_DIR = path.join(process.cwd(), ".data", "reports");
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,80}$/;
const KEY_PREFIX = "wpt";
const STORAGE_SETUP_MESSAGE =
  "Report storage is not set up. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to the environment, then redeploy.";

export class ReportStorageError extends Error {
  constructor(message = STORAGE_SETUP_MESSAGE) {
    super(message);
    this.name = "ReportStorageError";
  }
}

function hashKey(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function toPublic(stored: StoredReport): PublicReport {
  const { ownerKeyHash: _owner, shareToken: _share, ...report } = stored;
  return report;
}

/**
 * Cloud storage uses Upstash Redis over its REST API.
 * The Vercel Marketplace integration sets UPSTASH_REDIS_REST_* variables.
 * Older Vercel KV projects used KV_REST_API_* names, so accept both.
 * Without these variables the store falls back to local JSON files in .data/.
 */
function redisConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "").trim();
  return url && token ? { url, token } : null;
}

function usesCloudStorage(): boolean {
  return redisConfig() !== null;
}

function reportKey(id: string): string {
  return `${KEY_PREFIX}:report:${id}`;
}

function shareKey(token: string): string {
  return `${KEY_PREFIX}:share:${token}`;
}

async function redisExec(commands: (string | number)[][]): Promise<unknown[]> {
  const config = redisConfig();
  if (!config) throw new ReportStorageError();

  let response: Response;
  try {
    response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    throw new ReportStorageError(
      "Report storage could not be reached. Check UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, then try again.",
    );
  }

  if (!response.ok) {
    throw new ReportStorageError(
      "Report storage refused the request. Check UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, then try again.",
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ReportStorageError("Report storage returned an unreadable answer.");
  }
  if (!Array.isArray(data) || data.length !== commands.length) {
    throw new ReportStorageError("Report storage returned an unexpected answer.");
  }

  return data.map((entry) => {
    if (
      entry &&
      typeof entry === "object" &&
      "error" in entry &&
      (entry as { error?: unknown }).error
    ) {
      throw new ReportStorageError("Report storage refused the request.");
    }
    const result = (entry as { result?: unknown } | null)?.result;
    return result ?? null;
  });
}

function parseStored(raw: unknown): StoredReport | null {
  if (typeof raw !== "string" || !raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredReport;
    return parsed && typeof parsed === "object" && typeof parsed.id === "string"
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function fileFor(id: string): string | null {
  if (!ID_PATTERN.test(id)) return null;
  return path.join(REPORTS_DIR, `${id}.json`);
}

async function writeStored(stored: StoredReport): Promise<void> {
  const file = fileFor(stored.id);
  if (!file) throw new Error("Invalid report id.");

  if (usesCloudStorage()) {
    await redisExec([["SET", reportKey(stored.id), JSON.stringify(stored)]]);
    return;
  }
  if (process.env.VERCEL) throw new ReportStorageError();

  await fs.mkdir(REPORTS_DIR, { recursive: true });
  const temp = `${file}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  await fs.writeFile(temp, JSON.stringify(stored, null, 2), { encoding: "utf8", mode: 0o600 });
  await fs.rename(temp, file);
}

async function readStored(id: string): Promise<StoredReport | null> {
  const file = fileFor(id);
  if (!file) return null;

  if (usesCloudStorage()) {
    const [raw] = await redisExec([["GET", reportKey(id)]]);
    return parseStored(raw);
  }

  try {
    const data = await fs.readFile(file, "utf8");
    return JSON.parse(data) as StoredReport;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function createReport(
  input: Omit<PublicReport, "id" | "createdAt">,
): Promise<{ report: PublicReport; ownerKey: string }> {
  const id = crypto.randomUUID();
  const ownerKey = crypto.randomBytes(32).toString("base64url");
  const stored: StoredReport = {
    ...input,
    id,
    createdAt: new Date().toISOString(),
    ownerKeyHash: hashKey(ownerKey),
    shareToken: null,
  };
  await writeStored(stored);
  return { report: toPublic(stored), ownerKey };
}

export async function getReportById(id: string): Promise<PublicReport | null> {
  const stored = await readStored(id);
  return stored ? toPublic(stored) : null;
}

export async function getReportByShareToken(token: string): Promise<PublicReport | null> {
  if (!SHARE_TOKEN_PATTERN.test(token)) return null;

  if (usesCloudStorage()) {
    const [rawId] = await redisExec([["GET", shareKey(token)]]);
    if (typeof rawId !== "string" || !ID_PATTERN.test(rawId)) return null;
    const [raw] = await redisExec([["GET", reportKey(rawId)]]);
    const stored = parseStored(raw);
    if (!stored || !stored.shareToken || !safeEqual(stored.shareToken, token)) return null;
    return toPublic(stored);
  }

  let files: string[];
  try {
    files = await fs.readdir(REPORTS_DIR);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }

  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    try {
      const stored = JSON.parse(
        await fs.readFile(path.join(REPORTS_DIR, file), "utf8"),
      ) as StoredReport;
      if (stored.shareToken && safeEqual(stored.shareToken, token)) {
        return toPublic(stored);
      }
    } catch {
      // Skip a damaged record and keep looking.
    }
  }
  return null;
}

async function verifyOwner(id: string, ownerKey: string): Promise<StoredReport | null> {
  if (!ownerKey) return null;
  const stored = await readStored(id);
  if (!stored) return null;
  return safeEqual(hashKey(ownerKey), stored.ownerKeyHash) ? stored : null;
}

export async function getOrCreateShareToken(
  id: string,
  ownerKey: string,
): Promise<string | null> {
  const stored = await verifyOwner(id, ownerKey);
  if (!stored) return null;
  const token = stored.shareToken ?? crypto.randomBytes(24).toString("base64url");
  stored.shareToken = token;

  if (usesCloudStorage()) {
    await redisExec([
      ["SET", reportKey(id), JSON.stringify(stored)],
      ["SET", shareKey(token), id],
    ]);
  } else {
    await writeStored(stored);
  }
  return token;
}

export async function revokeShareToken(id: string, ownerKey: string): Promise<boolean> {
  const stored = await verifyOwner(id, ownerKey);
  if (!stored) return false;
  const previousToken = stored.shareToken;
  stored.shareToken = null;

  if (usesCloudStorage()) {
    const commands: (string | number)[][] = [["SET", reportKey(id), JSON.stringify(stored)]];
    if (previousToken) commands.push(["DEL", shareKey(previousToken)]);
    await redisExec(commands);
  } else {
    await writeStored(stored);
  }
  return true;
}

export async function deleteReport(id: string, ownerKey: string): Promise<boolean> {
  const stored = await verifyOwner(id, ownerKey);
  if (!stored) return false;

  if (usesCloudStorage()) {
    const commands: (string | number)[][] = [["DEL", reportKey(id)]];
    if (stored.shareToken) commands.push(["DEL", shareKey(stored.shareToken)]);
    await redisExec(commands);
    return true;
  }

  const file = fileFor(id);
  if (!file) return false;
  await fs.unlink(file);
  return true;
}
