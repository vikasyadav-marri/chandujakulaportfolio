import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MCP_TOOL_NAMES } from "../data/mcpTools.ts";
import { profile } from "../data/portfolio.ts";
import { getMcpEvents, subscribeMcpEvents } from "../lib/mcpEvents.ts";
import type { McpRequestEvent } from "../lib/mcpEvents.ts";
import { EASE_ENTRANCE } from "../lib/motion.ts";
import { GlassWindow } from "./GlassWindow.tsx";
import { StatusDot } from "./StatusDot.tsx";

/*
 * MCP observability window — genuinely data-backed.
 *
 * The events shown are the real requests the user's own tab made through the
 * MCP playground (`/mcp`): method, tool name, outcome, measured duration and
 * timestamp, recorded in memory by `src/lib/mcpEvents.ts`. Nothing is
 * simulated, no request counts are fabricated for effect, and the log is
 * empty until the visitor actually calls the server. Errors surface as real
 * error states; arguments and responses are never recorded (see the footer
 * note inside the window).
 */

const METHOD_LABEL: Record<string, string> = {
  initialize: "initialize · handshake",
  "tools/list": "tools/list · tool catalogue",
};

function eventLabel(event: McpRequestEvent): string {
  if (event.method === "tools/call") {
    return `tools/call · ${event.tool ?? "unknown tool"}`;
  }
  return METHOD_LABEL[event.method] ?? event.method;
}

function timeLabel(at: number): string {
  return new Date(at).toLocaleTimeString();
}

function durationLabel(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

export function McpLive() {
  const reduce = useReducedMotion() ?? false;
  const [events, setEvents] = useState<McpRequestEvent[]>(() => [...getMcpEvents()]);

  useEffect(() => {
    setEvents([...getMcpEvents()]);
    return subscribeMcpEvents(() => setEvents([...getMcpEvents()]));
  }, []);

  const recent = events.slice(-8).reverse();
  const okCount = events.filter((e) => e.ok).length;
  const errCount = events.length - okCount;

  const status =
    events.length === 0
      ? "no requests yet"
      : `${events.length} request${events.length === 1 ? "" : "s"} this session`;
  const statusTone = events.length === 0 ? undefined : errCount > 0 ? "warn" : "success";

  return (
    <GlassWindow
      title={`mcp · ${profile.mcpServerName}`}
      subtitle="/api/mcp · streamable http · stateless"
      status={status}
      statusTone={statusTone}
      controls
      contentClassName="flex h-full flex-col"
    >
      {recent.length > 0 ? (
        <>
          <ol
            aria-label="MCP requests recorded in this browser session"
            className="space-y-1.5"
          >
            <AnimatePresence initial={false}>
              {recent.map((event) => (
                <motion.li
                  key={event.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE_ENTRANCE }}
                  className="flex items-center justify-between gap-3 border border-line bg-ink px-3 py-2 font-mono text-[10.5px]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <StatusDot tone={event.ok ? "success" : "danger"} />
                    <span className="truncate text-paper">{eventLabel(event)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-muted">
                    <span className={event.ok ? "text-success" : "text-danger"}>
                      {event.ok ? "ok" : "error"}
                    </span>
                    <span>{durationLabel(event.durationMs)}</span>
                    <time dateTime={new Date(event.at).toISOString()}>{timeLabel(event.at)}</time>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <p className="mt-3 border-t border-line pt-3 font-mono text-[10px] text-muted">
            {events.length} recorded · {okCount} ok
            {errCount > 0 ? ` · ${errCount} error${errCount === 1 ? "" : "s"}` : ""} · showing the
            latest {recent.length}
          </p>
        </>
      ) : (
        <div className="flex flex-1 flex-col">
          <p className="text-sm leading-relaxed text-muted">
            No MCP requests in this browser session yet. Open the playground, connect, and call a
            tool — the requests you make appear here with method, tool, duration and outcome.
          </p>
          <ul aria-label="MCP tools served by this portfolio" className="mt-3 flex flex-wrap gap-1.5">
            {MCP_TOOL_NAMES.map((tool) => (
              <li
                key={tool}
                className="border border-line bg-ink px-2 py-1 font-mono text-[10px] text-muted"
              >
                {tool}
              </li>
            ))}
          </ul>
          <Link to="/mcp" className="btn-primary mt-5 self-start">
            Open the playground <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      )}

      <p className="mt-4 border-t border-line pt-3 font-mono text-[9.5px] leading-relaxed text-muted">
        Session log held in this tab&apos;s memory only — metadata only (method, tool, duration,
        outcome). Arguments and responses are never recorded; nothing is stored on the server.
      </p>
    </GlassWindow>
  );
}
