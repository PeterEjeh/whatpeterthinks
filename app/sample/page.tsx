import type { Metadata } from "next";
import { ReportView } from "@/components/report-view";
import { SAMPLE_REPORT } from "@/lib/sample";

export const metadata: Metadata = {
  title: "Sample report",
  description:
    "Read a full fictional What Peter Thinks report: receipts, the pattern, the mirror, the other reading and one next move.",
};

export default function SamplePage() {
  return <ReportView report={SAMPLE_REPORT} mode="sample" />;
}
