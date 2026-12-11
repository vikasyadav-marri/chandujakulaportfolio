import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { GlassWindow } from "../GlassWindow.tsx";
import { heroWindowsContent, profile } from "../../data/portfolio.ts";
import { MCP_TOOL_NAMES } from "../../data/mcpTools.ts";

/* The four floating hero windows.
   Honesty rules baked in: every figure traces to src/data/portfolio.ts,
   architecture diagrams are labelled as illustrations, and no window claims
   to be live unless it is (the MCP playground link is a real working route). */

/** Library Management System API scope — resume-backed only. */
export function TestReportWindow() {
  const { title, status, rows, footnote } = heroWindowsContent.apiSummary;
  return (
    <GlassWindow title={title} status={status} controls>
      <dl className="space-y-1.5 font-mono text-[10px]">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3">
            <dt className="truncate text-muted">{r.label}</dt>
            <dd className="shrink-0 text-paper">{r.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 border-t border-line pt-2 font-mono text-[9px] leading-relaxed text-muted">
        {footnote}
      </p>
    </GlassWindow>
  );
}

/** Library Management System layered flow — labelled illustrative. */
export function RetrievalPipelineWindow() {
  const { title, status, steps, footnote } = heroWindowsContent.layeredFlow;
  return (
    <GlassWindow title={title} status={status} controls>
      <ol className="relative space-y-1.5 font-mono text-[10px]">
        <span aria-hidden="true" className="absolute bottom-2 left-[7px] top-2 w-px bg-line" />
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex gap-2.5">
            <span className="relative z-10 mt-px grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full border border-line bg-ink-2 text-[8px] text-muted">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-paper">{s.label}</span>
              <span className="block text-[9px] text-muted">{s.note}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2.5 border-t border-line pt-2 font-mono text-[9px] leading-relaxed text-muted">
        {footnote}
      </p>
    </GlassWindow>
  );
}

/** Banking Management System operations & JDBC flow — resume-backed. */
export function EvidenceThreadWindow() {
  const { title, status, items, footnote } = heroWindowsContent.bankingFlow;
  return (
    <GlassWindow title={title} status={status} controls>
      <ol className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10px]">
        {items.map((item, i) => (
          <li key={item} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-tech" />
            <span className="truncate text-muted">
              <span className="mr-1 text-[8px] text-muted/70">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-paper">{item}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2.5 border-t border-line pt-2 font-mono text-[9px] leading-relaxed text-muted">
        {footnote}
      </p>
    </GlassWindow>
  );
}

/** MCP playground teaser — real tool names, real deep link to /mcp. */
export function McpPreviewWindow() {
  const tools = MCP_TOOL_NAMES;
  return (
    <GlassWindow title={`mcp · ${profile.mcpServerName}`} status="6 tools" controls>
      <ul className="space-y-1 font-mono text-[10px] text-muted">
        {tools.map((t) => (
          <li key={t} className="truncate">
            {t}
          </li>
        ))}
      </ul>
      <Link
        to="/mcp"
        className="pointer-events-auto mt-3 inline-flex items-center gap-1.5 border-t border-line pt-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-accent transition-opacity hover:opacity-70"
      >
        Open the playground <ArrowRight size={12} aria-hidden="true" />
      </Link>
    </GlassWindow>
  );
}
