import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How What Peter Thinks handles your chat, what is stored, who processes it, and how to delete or share a report.",
};

const sections = [
  {
    heading: "The short version",
    body: [
      "You choose one chat. It is parsed into messages, read by an AI model, and turned into a written report. Your raw chat is not saved by What Peter Thinks.",
      "The finished report is saved so you can open it again and share it if you want to. That report includes short quotes from the chat.",
    ],
  },
  {
    heading: "What happens to your chat",
    body: [
      "Your browser reads the file you upload or the text you paste. The parsed messages are sent to this app's server, and the transcript is sent to the AI provider so it can write the report.",
      "What Peter Thinks does not connect to WhatsApp, iMessage, Instagram, LINE or KakaoTalk. It does not ask for a login. Raw transcripts are processed in memory and are not written to the report store or our logs.",
      "The reader context box is sent with the request so Peter can understand the background. It is not saved after the report is made.",
    ],
  },
  {
    heading: "What is saved",
    body: [
      "Only the finished report and the facts needed to show it are stored: the report text, the short receipt quotes it contains, the names shown in the report, message counts and timing facts, and the date it was made.",
      "Reports are stored in a local folder on the server in this version. Each private report has an unguessable link. The key that lets you share or delete it stays in your browser, and the server keeps only a hash of that key.",
    ],
  },
  {
    heading: "The AI provider",
    body: [
      "By default, the transcript goes to BytePlus ModelArk through its OpenAI-compatible API. The app can also be configured to use another compatible provider. The provider processes the text to produce the analysis and report.",
      "No AI system is perfectly accurate. The provider's own data handling terms apply to its processing. Do not upload a chat you are not allowed to share, or one with secrets you do not want processed by an AI provider.",
    ],
  },
  {
    heading: "Sharing and deleting",
    body: [
      "A private report is not public. Pressing Share the report creates a separate link with its own random token. Anyone with that link can read the report, but the link does not let them delete it or turn sharing off.",
      "You can turn sharing off at any time. Any open share links stop working. You can also delete the report. That removes the stored report and turns off its private and shared links.",
      "The owner key lives in this browser's local storage. If you clear browser data or switch devices, you may not be able to manage the report from the new browser.",
    ],
  },
  {
    heading: "What Peter is not",
    body: [
      "Peter reads visible patterns in words, effort, timing and tone. He cannot know what someone secretly feels, and he does not diagnose anyone. Reports are for reflection and fun, not therapy, legal, medical or safety advice.",
      "If a chat involves abuse, threats, self-harm or a crisis, do not rely on an AI report. Contact a real person you trust or local emergency or support services.",
    ],
  },
  {
    heading: "Limits",
    body: [
      "This version accepts up to 2 MB of chat text and 50,000 messages. It reads text exports and plain Name: message transcripts. It does not read screenshots, voice notes or video.",
      "There are no accounts and no payments in this version. Reports are reviewed by you, the reader, and shared only when you choose a share link.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="border-b border-line/70">
        <div className="mx-auto flex h-16 max-w-[900px] items-center px-4 sm:h-[72px] sm:px-8">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-panel/70 text-cream transition hover:border-accent hover:text-accent"
          >
            <ArrowLeft size={20} strokeWidth={1.8} />
          </Link>
          <p className="ml-4 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
            What Peter Thinks · Privacy
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[760px] px-4 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-16">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Plain-language privacy
        </p>
        <h1 className="mt-4 font-serif text-[2.3rem] leading-[1] tracking-[-0.015em] text-cream sm:text-[4rem]">
          Your chat is yours. The report is yours to share or delete.
        </h1>
        <p className="mt-5 max-w-[600px] text-[18px] leading-[1.65] text-muted">
          Last updated December 16, 2026. Here is what happens when you give Peter a chat,
          without the legal fog.
        </p>

        <div className="mt-12 space-y-11">
          {sections.map((section, index) => (
            <section key={section.heading} className="border-t border-line/70 pt-7">
              <div className="flex gap-4">
                <span className="mt-1.5 font-mono text-[10px] text-accent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h2 className="font-serif text-[1.7rem] leading-[1.1] text-cream sm:text-[2.25rem]">
                    {section.heading}
                  </h2>
                  <div className="mt-4 space-y-4 text-[16.5px] leading-[1.7] text-cream-soft/90">
                    {section.body.map((paragraph, paragraphIndex) => (
                      <p key={paragraphIndex}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-[24px] border border-line bg-panel/65 p-5 sm:p-6">
          <p className="font-serif text-[1.6rem] leading-[1.25] text-cream">
            Want to see the report format first?
          </p>
          <p className="mt-2 text-[15px] leading-[1.6] text-muted">
            The sample report uses a fictional chat. No real conversation is inside it.
          </p>
          <Link
            href="/sample"
            className="mt-5 inline-flex rounded-full bg-cream px-5 py-3 text-[14px] font-semibold text-ink transition hover:bg-accent"
          >
            Read the sample report
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
