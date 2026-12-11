/**
 * JsonViewer — syntax-highlighted JSON rendered as React elements.
 *
 * Security: server-controlled response text is NEVER passed through
 * dangerouslySetInnerHTML. The JSON string is tokenized (see jsonTokens.ts)
 * into typed spans and React escapes all text content, so HTML/script
 * injection in tool output or error messages is impossible by construction.
 */

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { tokenizeJson } from "./jsonTokens.ts";
import type { JsonTokenType } from "./jsonTokens.ts";

const TOKEN_CLASSES: Record<JsonTokenType, string> = {
  key: "text-amber-400",
  string: "text-green-400",
  number: "text-violet-400",
  boolean: "text-blue-400",
  null: "text-muted",
  punctuation: "text-paper",
};

export function JsonViewer({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const tokens = useMemo(() => tokenizeJson(value), [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "JSON copied" : "Copy JSON"}
        className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-line bg-ink px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre
        className="overflow-auto rounded-none border border-line bg-ink-2 p-4 pt-10 font-mono text-xs leading-relaxed text-paper"
        style={{ maxHeight: 480, tabSize: 2 }}
        aria-label="JSON response"
      >
        {tokens.map((t, i) => (
          <span key={i} className={TOKEN_CLASSES[t.type]}>
            {t.text}
          </span>
        ))}
      </pre>
    </div>
  );
}
