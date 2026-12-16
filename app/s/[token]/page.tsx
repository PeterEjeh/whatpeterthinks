import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report-view";
import { getReportByShareToken } from "@/lib/reports/store";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const report = await getReportByShareToken(token);
  return {
    title: report ? report.report.title : "Shared report not found",
    robots: { index: false, follow: false },
  };
}

export default async function SharedReportPage({ params }: PageProps) {
  const { token } = await params;
  const report = await getReportByShareToken(token);
  if (!report) notFound();
  return <ReportView report={report} mode="shared" />;
}
