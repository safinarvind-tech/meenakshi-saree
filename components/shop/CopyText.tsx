"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Shows a value (like a UPI ID) with a button that copies it. */
export function CopyText({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: the value is still on screen to copy by hand
        }
      }}
      className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 font-mono text-sm hover:border-plum"
    >
      {value}
      {copied ? <Check className="size-4 text-emerald-700" /> : <Copy className="size-4 text-muted" />}
      <span className="sr-only" role="status">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
