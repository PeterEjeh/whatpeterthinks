import { NextResponse } from "next/server";
import {
  ReportStorageError,
  getOrCreateShareToken,
  revokeShareToken,
} from "@/lib/reports/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: { ownerKey?: unknown; enabled?: unknown };
  try {
    body = (await request.json()) as { ownerKey?: unknown; enabled?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (
    typeof body.ownerKey !== "string" ||
    !body.ownerKey ||
    typeof body.enabled !== "boolean"
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (!body.enabled) {
      const revoked = await revokeShareToken(id, body.ownerKey);
      if (!revoked) {
        return NextResponse.json({ error: "Report not found." }, { status: 404 });
      }
      return NextResponse.json({ shared: false });
    }

    const token = await getOrCreateShareToken(id, body.ownerKey);
    if (!token) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }
    return NextResponse.json({ shared: true, token });
  } catch (error) {
    if (error instanceof ReportStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
