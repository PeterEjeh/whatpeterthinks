"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLine({ text, light = false }: { text: string; light?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy this message"
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] transition ${
        light
          ? "border-cream/20 text-cream/80 hover:border-accent hover:text-accent"
          : "border-ink/20 text-ink/75 hover:border-ink hover:text-ink"
      }`}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
