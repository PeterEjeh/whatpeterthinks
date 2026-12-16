import type { Metadata } from "next";
import { StartWizard } from "@/components/start-wizard";

export const metadata: Metadata = {
  title: "Start a reading",
  description:
    "Add a chat, confirm who is who, and let Peter write the honest, funny, specific report.",
};

export default function StartPage() {
  return <StartWizard />;
}
