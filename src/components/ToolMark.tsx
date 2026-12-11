import { cn } from "../lib/cn.ts";
import { getToolIcon } from "../lib/toolIcons.ts";

interface ToolMarkProps {
  /** Technology display name, e.g. "PostgreSQL" or "GitHub Actions". */
  name: string;
  /** Icon size in px. */
  size?: number;
  className?: string;
}

/**
 * Brand mark for a real, portfolio-backed technology. Renders nothing when no
 * brand mark exists — ToolChip then shows a text-only fallback.
 *
 * Decorative: the surrounding label (chip) carries the accessible name, so
 * the svg is aria-hidden to avoid duplicate screen-reader output.
 */
export function ToolMark({ name, size = 14, className }: ToolMarkProps) {
  const icon = getToolIcon(name);
  if (!icon) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <path d={icon.path} />
    </svg>
  );
}
