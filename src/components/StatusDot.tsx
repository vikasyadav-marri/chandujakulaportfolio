import { cn } from "../lib/cn.ts";

export type StatusTone = "success" | "danger" | "warn" | "tech" | "muted";

const TONE_CLASS: Record<StatusTone, string> = {
  success: "bg-success",
  danger: "bg-danger",
  warn: "bg-warn",
  tech: "bg-tech",
  muted: "bg-line-strong",
};

/**
 * Tiny decorative status dot. Purely visual (aria-hidden): every surface that
 * uses it pairs it with a real text label ("ok", "error", "passing", …) so the
 * state is never conveyed by colour alone.
 */
export function StatusDot({ tone, className }: { tone: StatusTone; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block h-1.5 w-1.5 shrink-0 rounded-full", TONE_CLASS[tone], className)}
    />
  );
}
