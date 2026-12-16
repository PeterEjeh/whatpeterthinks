import { NextResponse } from "next/server";
import { ReportStorageError, deleteReport } from "@/lib/reports/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: { ownerKey?: unknown };
  try {
    body = (await request.json()) as { ownerKey?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.ownerKey !== "string" || !body.ownerKey) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const deleted = await deleteReport(id, body.ownerKey);
    if (!deleted) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof ReportStorageError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
