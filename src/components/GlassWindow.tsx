import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";

interface GlassWindowProps {
  title?: string;
  subtitle?: string;
  /**
   * Optional status label. Caller-supplied only — this shell never claims
   * that its content is live, connected or in production by itself. Any
   * simulated content must be explicitly labelled by the caller.
   */
  status?: ReactNode;
  /** Optional pill tone for the status label (real semantics only). */
  statusTone?: "accent" | "coral" | "tech" | "success" | "warn" | "danger";
  /** Decorative window-control dots (purely visual, hidden from AT). */
  controls?: boolean;
  /** Optional right-aligned header content (links, actions). */
  headerAside?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

/**
 * Reusable glass-window shell for technical panels: floating hero windows and
 * inline engineering cards. Header is optional; content area is open — later
 * phases insert real project data, MCP request data or labelled illustrations.
 */
export function GlassWindow({
  title,
  subtitle,
  status,
  statusTone,
  controls = false,
  headerAside,
  children,
  className,
  contentClassName,
}: GlassWindowProps) {
  const hasHeader = Boolean(title || subtitle || status || headerAside || controls);

  return (
    <div className={cn("glass-window", className)}>
      {hasHeader && (
        <div className="glass-header">
          <div className="flex min-w-0 items-center gap-3">
            {controls && (
              <span className="glass-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            {(title || subtitle) && (
              <span className="min-w-0">
                {title && (
                  <span className="block truncate font-display text-sm font-medium text-paper">
                    {title}
                  </span>
                )}
                {subtitle && (
                  <span className="block truncate font-mono text-[0.6875rem] text-muted">
                    {subtitle}
                  </span>
                )}
              </span>
            )}
          </div>
          {(status || headerAside) && (
            <span className="flex shrink-0 items-center gap-2">
              {status && (
                <span className="pill" data-tone={statusTone}>
                  {status}
                </span>
              )}
              {headerAside}
            </span>
          )}
        </div>
      )}
      <div className={cn("p-4 md:p-5", contentClassName)}>{children}</div>
    </div>
  );
}
