/**
 * MCP Playground page — /mcp
 *
 * Implements a genuine MCP client: uses the Streamable HTTP protocol to talk
 * to /api/mcp. Does NOT simulate or fake MCP responses.
 *
 * Architecture:
 *  - useMcpClient hook: manages the JSON-RPC lifecycle over fetch (POST).
 *  - ConnectionPanel: shows real reachability result from initialize handshake.
 *  - ToolCatalogue: lists tools from tools/list.
 *  - ToolExplorer: calls tools/call and renders real results.
 *  - JsonViewer: syntax-highlighted JSON from actual server responses.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Terminal,
  Plug,
  Unplug,
  Copy,
  Check,
  ChevronRight,
  Loader2,
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";
import { Reveal } from "./Reveal.tsx";
import { JsonViewer } from "./JsonViewer.tsx";
import { trackMcpRequest } from "../lib/mcpEvents.ts";
import { profile } from "../data/portfolio.ts";

// ---------------------------------------------------------------------------
// Types mirroring MCP JSON-RPC 2.0 protocol shapes
// ---------------------------------------------------------------------------

interface McpTool {
  name: string;
  description?: string;
  inputSchema: {
    type: "object";
    properties?: Record<string, { type: string; description?: string; enum?: string[] }>;
    required?: string[];
  };
}

interface McpContent {
  type: "text";
  text: string;
}

interface McpCallResult {
  content: McpContent[];
  isError?: boolean;
}

type ConnectionStatus = "idle" | "connecting" | "connected" | "error";

interface ConnectionState {
  status: ConnectionStatus;
  error?: string;
  serverInfo?: { name: string; version: string };
  protocolVersion?: string;
}

// ---------------------------------------------------------------------------
// MCP JSON-RPC client (stateless Streamable HTTP — POST only)
// ---------------------------------------------------------------------------

const MCP_ENDPOINT = "/api/mcp";
let _requestId = 1;
let _protocolVersion: string | null = null;

function mcpHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    ...(_protocolVersion ? { "MCP-Protocol-Version": _protocolVersion } : {}),
  };
}

function extractShortReason(res: Response, bodyText: string): string {
  const trimmed = bodyText.trim();
  if (!trimmed) {
    return res.statusText || "Empty response body";
  }
  try {
    const parsed = JSON.parse(trimmed) as {
      error?: string | { message?: string };
      message?: string;
    };
    if (typeof parsed.error === "string" && parsed.error.trim()) {
      return parsed.error.trim();
    }
    if (parsed.error && typeof parsed.error === "object" && parsed.error.message) {
      return parsed.error.message;
    }
    if (typeof parsed.message === "string" && parsed.message.trim()) {
      return parsed.message.trim();
    }
  } catch {
    // Non-JSON error body — fall back to a concise single-line snippet.
  }
  return trimmed.replace(/\s+/g, " ").slice(0, 140);
}

async function mcpPost<T>(method: string, params?: unknown): Promise<T> {
  const toolName =
    method === "tools/call" &&
    params !== null &&
    typeof params === "object" &&
    typeof (params as { name?: unknown }).name === "string"
      ? (params as { name: string }).name
      : undefined;
  return trackMcpRequest(method, toolName, async () => {
    const id = _requestId++;
    const body = JSON.stringify({
      jsonrpc: "2.0",
      id,
      method,
      params: params ?? {},
    });

    const res = await fetch(MCP_ENDPOINT, {
      method: "POST",
      headers: mcpHeaders(),
      body,
    });

    const text = await res.text().catch(() => "");

    if (!res.ok) {
      const reason = extractShortReason(res, text);
      throw new Error(`HTTP ${res.status}: ${reason}`);
    }

    const contentType = res.headers.get("content-type") ?? "";

    // Handle SSE (server-sent events) — read until we get our result
    if (contentType.includes("text/event-stream")) {
      if (!text.trim()) {
        throw new Error(`HTTP ${res.status}: Empty SSE response`);
      }
      const lines = text.split("\n");
      for (const line of lines) {
        if (line.startsWith("data:")) {
          try {
            const payload = JSON.parse(line.slice(5).trim()) as {
              id?: number;
              result?: T;
              error?: { message: string };
            };
            if (payload.id === id) {
              if (payload.error) throw new Error(payload.error.message);
              return payload.result as T;
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }
      throw new Error("No matching response in SSE stream");
    }

    // Standard JSON response — only parse when body is non-empty
    if (!text.trim()) {
      throw new Error(
        `HTTP ${res.status}: ${res.statusText || "Empty response body"}`
      );
    }

    let json: {
      result?: T;
      error?: { message: string; code?: number };
    };
    try {
      json = JSON.parse(text) as {
        result?: T;
        error?: { message: string; code?: number };
      };
    } catch {
      throw new Error(`HTTP ${res.status}: Invalid JSON response`);
    }

    if (json.error) throw new Error(json.error.message);
    if (json.result === undefined) {
      throw new Error(`HTTP ${res.status}: Missing JSON-RPC result`);
    }
    return json.result;
  });
}

/**
 * Fire-and-forget notification (no id, no response body expected).
 * The server replies 202 Accepted with an empty body.
 */
async function mcpNotify(method: string, params?: unknown): Promise<void> {
  const res = await fetch(MCP_ENDPOINT, {
    method: "POST",
    headers: mcpHeaders(),
    body: JSON.stringify({ jsonrpc: "2.0", method, params: params ?? {} }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const reason = extractShortReason(res, text);
    throw new Error(`HTTP ${res.status}: ${reason}`);
  }
}

// ---------------------------------------------------------------------------
// useMcpClient hook
// ---------------------------------------------------------------------------

function useMcpClient() {
  const [connection, setConnection] = useState<ConnectionState>({ status: "idle" });
  const [tools, setTools] = useState<McpTool[]>([]);

  const connect = useCallback(async () => {
    setConnection({ status: "connecting" });
    try {
      const result = await mcpPost<{
        serverInfo: { name: string; version: string };
        capabilities: unknown;
        protocolVersion: string;
      }>("initialize", {
        protocolVersion: "2024-11-05",
        clientInfo: { name: "mcp-playground", version: "1.0.0" },
        capabilities: {},
      });
      // Negotiated version is echoed back on every subsequent request.
      _protocolVersion = result.protocolVersion;
      setConnection({
        status: "connected",
        serverInfo: result.serverInfo,
        protocolVersion: result.protocolVersion,
      });
      // MCP lifecycle: the client MUST send notifications/initialized
      // before issuing any further requests.
      await mcpNotify("notifications/initialized");
      // Fetch tool list
      const toolsResult = await mcpPost<{ tools: McpTool[] }>("tools/list");
      setTools(toolsResult.tools ?? []);
    } catch (err) {
      setTools([]);
      setConnection({
        status: "error",
        error: err instanceof Error ? err.message : "Connection failed",
      });
    }
  }, []);

  const disconnect = useCallback(() => {
    _protocolVersion = null;
    setConnection({ status: "idle" });
    setTools([]);
  }, []);

  const callTool = useCallback(
    async (name: string, args: Record<string, unknown>): Promise<McpCallResult> => {
      return mcpPost<McpCallResult>("tools/call", { name, arguments: args });
    },
    []
  );

  return { connection, tools, connect, disconnect, callTool };
}

// ---------------------------------------------------------------------------
// ConnectionPanel
// ---------------------------------------------------------------------------

function ConnectionPanel({
  connection,
  onConnect,
  onDisconnect,
}: {
  connection: ConnectionState;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const isConnected = connection.status === "connected";
  const isConnecting = connection.status === "connecting";

  return (
    <div className="border border-line bg-ink p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Connection
          </h2>
          <p className="mt-2 font-mono text-sm text-paper">
            {MCP_ENDPOINT}
          </p>
          <p className="mt-1 font-mono text-xs text-muted">
            Streamable HTTP · stateless · JSON-RPC 2.0
            {connection.protocolVersion ? ` · protocol ${connection.protocolVersion}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Status indicator */}
          <span className="flex items-center gap-2 font-mono text-xs">
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${
                isConnected
                  ? "bg-green-400"
                  : isConnecting
                  ? "animate-pulse bg-amber-400"
                  : connection.status === "error"
                  ? "bg-red-400"
                  : "bg-line"
              }`}
            />
            <span className="text-muted">
              {isConnected
                ? `Connected · ${connection.serverInfo?.name ?? "MCP Server"}`
                : isConnecting
                ? "Connecting…"
                : connection.status === "error"
                ? "Error"
                : "Disconnected"}
            </span>
          </span>

          {isConnected ? (
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-2 border border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-paper transition-colors hover:border-accent hover:text-accent"
            >
              <Unplug size={13} aria-hidden /> Disconnect
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              disabled={isConnecting}
              className="inline-flex items-center gap-2 border border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-paper transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {isConnecting ? (
                <Loader2 size={13} className="animate-spin" aria-hidden />
              ) : (
                <Plug size={13} aria-hidden />
              )}
              {isConnecting ? "Connecting" : "Connect"}
            </button>
          )}
        </div>
      </div>

      {connection.status === "error" && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 border border-red-800/40 bg-red-950/20 p-3 font-mono text-xs text-red-300"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span>{connection.error}</span>
        </div>
      )}

      {isConnected && connection.serverInfo && (
        <p className="mt-3 font-mono text-xs text-muted">
          Server: {connection.serverInfo.name} v{connection.serverInfo.version}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ToolCatalogue
// ---------------------------------------------------------------------------

function ToolCatalogue({
  tools,
  selected,
  onSelect,
}: {
  tools: McpTool[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  if (tools.length === 0) {
    return (
      <div className="border border-line bg-ink p-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
          Tools
        </h2>
        <p className="mt-4 font-mono text-xs text-muted">
          Connect to load the tool catalogue.
        </p>
      </div>
    );
  }

  return (
    <div className="border border-line bg-ink">
      <div className="border-b border-line p-6">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
          Tools · {tools.length}
        </h2>
        <p className="mt-1 font-mono text-xs text-muted">
          Select a tool to explore it.
        </p>
      </div>
      <ul role="list">
        {tools.map((tool) => (
          <li key={tool.name}>
            <button
              type="button"
              onClick={() => onSelect(tool.name)}
              aria-pressed={selected === tool.name}
              className={`flex w-full items-start gap-3 border-b border-line p-4 text-left transition-colors last:border-b-0 hover:bg-ink-2 ${
                selected === tool.name ? "bg-ink-2" : ""
              }`}
            >
              <ChevronRight
                size={14}
                className={`mt-0.5 shrink-0 transition-transform ${
                  selected === tool.name ? "rotate-90 text-accent" : "text-muted"
                }`}
                aria-hidden
              />
              <div>
                <p className="font-mono text-sm text-paper">{tool.name}</p>
                <p className="mt-0.5 font-mono text-xs text-muted line-clamp-2">
                  {tool.description}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ToolExplorer
// ---------------------------------------------------------------------------

function ToolExplorer({
  tool,
  onCall,
}: {
  tool: McpTool | undefined;
  onCall: (name: string, args: Record<string, unknown>) => Promise<McpCallResult>;
}) {
  const [args, setArgs] = useState<Record<string, string>>({});
  const [result, setResult] = useState<McpCallResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);

  // Reset when tool changes
  useEffect(() => {
    setArgs({});
    setResult(null);
    setCallError(null);
  }, [tool?.name]);

  if (!tool) {
    return (
      <div className="flex h-48 items-center justify-center border border-line bg-ink">
        <p className="font-mono text-xs text-muted">
          Select a tool from the catalogue.
        </p>
      </div>
    );
  }

  const properties = tool.inputSchema.properties ?? {};
  const required = tool.inputSchema.required ?? [];
  const hasParams = Object.keys(properties).length > 0;

  const handleCall = async () => {
    setLoading(true);
    setCallError(null);
    setResult(null);
    try {
      // Coerce enum/string params from form inputs
      const coerced: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(args)) {
        if (v !== "") coerced[k] = v;
      }
      const res = await onCall(tool.name, coerced);
      setResult(res);
    } catch (err) {
      setCallError(err instanceof Error ? err.message : "Call failed");
    } finally {
      setLoading(false);
    }
  };

  const resultText =
    result?.content
      .filter((c) => c.type === "text")
      .map((c) => {
        try {
          return JSON.stringify(JSON.parse(c.text), null, 2);
        } catch {
          return c.text;
        }
      })
      .join("\n") ?? "";

  return (
    <div className="border border-line bg-ink">
      <div className="border-b border-line p-6">
        <h3 className="font-mono text-sm text-paper">{tool.name}</h3>
        <p className="mt-1 font-mono text-xs text-muted">{tool.description}</p>
      </div>

      {hasParams && (
        <div className="border-b border-line p-6">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Parameters
          </p>
          <div className="space-y-4">
            {Object.entries(properties).map(([key, schema]) => {
              const isRequired = required.includes(key);
              return (
                <div key={key}>
                  <label
                    htmlFor={`param-${key}`}
                    className="mb-1.5 flex items-center gap-2 font-mono text-xs text-muted"
                  >
                    {key}
                    {isRequired && (
                      <span className="text-accent" aria-label="required">
                        *
                      </span>
                    )}
                    <span className="text-line">({schema.type})</span>
                  </label>
                  {schema.enum ? (
                    <select
                      id={`param-${key}`}
                      value={args[key] ?? ""}
                      onChange={(e) =>
                        setArgs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="w-full border border-line bg-ink-2 px-3 py-2 font-mono text-xs text-paper focus:border-accent focus:outline-none"
                    >
                      <option value="">— choose —</option>
                      {schema.enum.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`param-${key}`}
                      type="text"
                      value={args[key] ?? ""}
                      onChange={(e) =>
                        setArgs((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      placeholder={schema.description ?? key}
                      className="w-full border border-line bg-ink-2 px-3 py-2 font-mono text-xs text-paper placeholder:text-line focus:border-accent focus:outline-none"
                    />
                  )}
                  {schema.description && (
                    <p className="mt-1 font-mono text-xs text-muted">
                      {schema.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="p-6">
        <button
          type="button"
          onClick={handleCall}
          disabled={loading}
          className="magnetic inline-flex items-center gap-2 bg-accent px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.12em] text-accent-ink hover:brightness-110 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={13} className="animate-spin" aria-hidden />
          ) : (
            <Terminal size={13} aria-hidden />
          )}
          {loading ? "Calling…" : "Call tool"}
        </button>
      </div>

      {callError && (
        <div
          role="alert"
          className="mx-6 mb-6 flex items-start gap-2 border border-red-800/40 bg-red-950/20 p-3 font-mono text-xs text-red-300"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden />
          {callError}
        </div>
      )}

      {result && (
        <div className="border-t border-line p-6">
          {result.isError && (
            <p className="mb-3 font-mono text-xs text-red-300">
              Tool returned an error:
            </p>
          )}
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Response
          </p>
          <JsonViewer value={resultText} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CopyBlock — copyable code snippet
// ---------------------------------------------------------------------------

function CopyBlock({ code, lang = "json" }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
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
        aria-label={copied ? "Copied" : "Copy code"}
        className="absolute right-3 top-3 inline-flex items-center gap-1.5 border border-line bg-ink px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        {copied ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre
        className="overflow-auto border border-line bg-ink-2 p-4 pt-10 font-mono text-xs leading-relaxed text-paper"
        aria-label={`${lang} code block`}
      >
        {code}
      </pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

const CLAUDE_CONFIG = `{
  "mcpServers": {
    "${profile.mcpServerName}": {
      "type": "http",
      "url": "${profile.canonicalUrl}/api/mcp"
    }
  }
}`;

const CURSOR_CONFIG = `{
  "mcp": {
    "servers": {
      "${profile.mcpServerName}": {
        "type": "http",
        "url": "${profile.canonicalUrl}/api/mcp"
      }
    }
  }
}`;

const CURL_EXAMPLE = `curl -X POST ${profile.canonicalUrl}/api/mcp \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "get_profile",
      "arguments": {}
    }
  }'`;

export function MCPPlayground() {
  const { connection, tools, connect, disconnect, callTool } = useMcpClient();
  const [selectedTool, setSelectedTool] = useState<string | null>(null);
  const toolObj = tools.find((t) => t.name === selectedTool);
  const explorerRef = useRef<HTMLDivElement>(null);

  const handleSelect = (name: string) => {
    setSelectedTool(name);
    // Scroll to explorer on mobile
    setTimeout(() => {
      explorerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  return (
    <>
      {/* Hero */}
      <section
        id="mcp-hero"
        aria-label="MCP Playground"
        className="relative z-10 border-b border-line"
      >
        <div className="mx-auto max-w-6xl px-6 pb-16 pt-28 md:pt-32">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
              MCP · Model Context Protocol
            </p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl font-bold tracking-tight text-paper md:text-5xl">
              Portfolio as a machine-readable API.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
              This portfolio exposes a live{" "}
              <a
                href="https://modelcontextprotocol.io"
                target="_blank"
                rel="noreferrer"
                className="text-paper underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
              >
                Model Context Protocol <ArrowUpRight size={14} className="inline" aria-hidden />
              </a>{" "}
              server at <code className="font-mono text-xs text-accent">/api/mcp</code>. Any MCP-compatible
              client — Claude Desktop, Cursor, or the MCP Inspector — can call the tools
              below to query projects, skills, experience and certifications directly.
              No hallucination: every answer comes from the same data that powers the portfolio.
            </p>
          </Reveal>
        </div>
      </section>

      {/* What MCP makes possible */}
      <section aria-label="What MCP enables" className="relative z-10 border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  label: "Precise retrieval",
                  desc: "Ask an MCP client to evaluate fit for a Java backend role — it calls get_profile, get_experience, and get_project_details, returning only resume-backed data.",
                },
                {
                  label: "Structured output",
                  desc: "Every tool returns typed JSON. No markdown formatting tricks, no summarisation loss. Parse it, display it, analyse it.",
                },
                {
                  label: "Composable",
                  desc: "Combine tools in a single client session: list_projects → get_project_details → get_skills for a full technical picture.",
                },
              ].map(({ label, desc }) => (
                <div key={label} className="border border-line bg-ink p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                    {label}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{desc}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Connection panel */}
      <section aria-label="Connection status" className="relative z-10 border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <ConnectionPanel
              connection={connection}
              onConnect={connect}
              onDisconnect={disconnect}
            />
          </Reveal>
        </div>
      </section>

      {/* Tool catalogue + explorer */}
      <section aria-label="Tool explorer" className="relative z-10 border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-accent">
              Tool explorer
            </p>
          </Reveal>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            {/* Catalogue */}
            <div className="lg:col-span-2">
              <Reveal>
                <ToolCatalogue
                  tools={tools}
                  selected={selectedTool}
                  onSelect={handleSelect}
                />
              </Reveal>
            </div>
            {/* Explorer */}
            <div className="lg:col-span-3" ref={explorerRef}>
              <Reveal delay={0.08}>
                <ToolExplorer
                  tool={toolObj}
                  onCall={callTool}
                />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Endpoint + config */}
      <section aria-label="Client configuration" className="relative z-10 border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-accent">
              Configure your MCP client
            </p>
          </Reveal>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Reveal>
              <div>
                <p className="mb-3 font-mono text-xs text-muted">
                  Claude Desktop (claude_desktop_config.json)
                </p>
                <CopyBlock code={CLAUDE_CONFIG} />
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <div>
                <p className="mb-3 font-mono text-xs text-muted">
                  Cursor (.cursor/mcp.json)
                </p>
                <CopyBlock code={CURSOR_CONFIG} />
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <div className="mt-6">
              <p className="mb-3 font-mono text-xs text-muted">
                curl — call get_profile directly
              </p>
              <CopyBlock code={CURL_EXAMPLE} lang="bash" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Setup guide */}
      <section aria-label="Setup guide" className="relative z-10 border-b border-line">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-accent">
              Setup guide
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Claude Desktop",
                  desc: `Open Settings → Developer → Edit Config. Add the ${profile.mcpServerName} server block under "mcpServers". Restart Claude.`,
                  link: "https://modelcontextprotocol.io/quickstart/user",
                  linkLabel: "MCP docs →",
                },
                {
                  step: "02",
                  title: "Cursor",
                  desc: 'Open Settings → MCP → Add Server. Set type to "http" and URL to the endpoint above. Tools appear in the AI pane.',
                  link: "https://docs.cursor.com/context/model-context-protocol",
                  linkLabel: "Cursor docs →",
                },
                {
                  step: "03",
                  title: "MCP Inspector",
                  desc: "Run npx @modelcontextprotocol/inspector, enter the endpoint URL, and use the GUI to initialize, list tools, and execute calls.",
                  link: "https://github.com/modelcontextprotocol/inspector",
                  linkLabel: "Inspector repo →",
                },
              ].map(({ step, title, desc, link, linkLabel }) => (
                <div key={step} className="border border-line bg-ink p-6">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
                    {step}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold text-paper">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{desc}</p>
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-accent transition-opacity hover:opacity-70"
                  >
                    {linkLabel} <ArrowUpRight size={12} aria-hidden />
                  </a>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Security note */}
      <section aria-label="Security notes" className="relative z-10">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <Reveal>
            <div className="border border-line bg-ink p-6">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                Security
              </p>
              <ul className="mt-4 space-y-2">
                {[
                  "All tools are read-only. No write operations, no email dispatch, no external system mutations.",
                  "Origin validation: browser requests from unlisted origins are rejected with 403.",
                  "Request-size cap: 512 KB maximum body.",
                  "No API keys, environment secrets, or filesystem paths are exposed through any tool.",
                  "Only data intentionally designated as public portfolio content is served.",
                ].map((note) => (
                  <li key={note} className="flex gap-3 text-sm text-muted">
                    <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
