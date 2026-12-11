import { cn } from "../lib/cn.ts";
import { getToolIcon } from "../lib/toolIcons.ts";
import { ToolMark } from "./ToolMark.tsx";

interface ToolChipProps {
  /** Technology display name — must exist in src/data/portfolio.ts. */
  name: string;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Pill for a real technology: brand mark (when available) + text label.
 * Missing brand marks degrade to a clean text-only chip — never a broken
 * image or placeholder glyph.
 */
export function ToolChip({ name, size = "md", className }: ToolChipProps) {
  const hasIcon = Boolean(getToolIcon(name));
  return (
    <span className={cn("icon-chip", size === "sm" && "icon-chip-sm", className)}>
      {hasIcon && <ToolMark name={name} size={size === "sm" ? 11 : 13} />}
      <span>{name}</span>
    </span>
  );
}
