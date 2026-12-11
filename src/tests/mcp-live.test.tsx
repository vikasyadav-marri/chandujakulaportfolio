// @vitest-environment jsdom
/**
 * McpLive — the observability window must be genuinely data-backed:
 * empty until real requests occur, then showing exactly the recorded
 * events (method, tool, outcome, duration) with no invented rows.
 * Tool names are asserted against the actual `api/mcp.ts` declarations.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { McpLive } from "../components/McpLive.tsx";
import { MCP_TOOL_NAMES } from "../data/mcpTools.ts";
import { clearMcpEvents, recordMcpEvent } from "../lib/mcpEvents.ts";

function renderMcpLive() {
  return render(
    <MemoryRouter>
      <McpLive />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearMcpEvents();
});

describe("McpLive", () => {
  it("shows an honest empty state with the real tools and no fabricated events", () => {
    renderMcpLive();
    expect(screen.getByText(/no mcp requests in this browser session yet/i)).toBeInTheDocument();
    expect(screen.getByText("no requests yet")).toBeInTheDocument();
    for (const tool of MCP_TOOL_NAMES) {
      expect(screen.getByText(tool)).toBeInTheDocument();
    }
    const link = screen.getByRole("link", { name: /open the playground/i });
    expect(link).toHaveAttribute("href", "/mcp");
    expect(
      screen.queryByRole("list", { name: /mcp requests recorded/i }),
    ).not.toBeInTheDocument();
  });

  it("states its privacy and retention behavior", () => {
    renderMcpLive();
    expect(screen.getByText(/metadata only/i)).toBeInTheDocument();
    expect(screen.getByText(/never recorded/i)).toBeInTheDocument();
  });

  it("renders exactly the recorded session events with real statuses and labels", () => {
    recordMcpEvent({ method: "initialize", ok: true, durationMs: 41.2, at: Date.now() });
    recordMcpEvent({ method: "tools/list", ok: true, durationMs: 12.8, at: Date.now() });
    recordMcpEvent({ method: "tools/call", tool: "get_profile", ok: false, durationMs: 900.4, at: Date.now() });

    renderMcpLive();

    const list = screen.getByRole("list", {
      name: /mcp requests recorded in this browser session/i,
    });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(list).getByText("tools/call · get_profile")).toBeInTheDocument();
    expect(within(list).getByText("initialize · handshake")).toBeInTheDocument();
    expect(within(list).getByText("tools/list · tool catalogue")).toBeInTheDocument();
    expect(within(list).getByText("error")).toBeInTheDocument();
    expect(within(list).getAllByText("ok")).toHaveLength(2);
    expect(screen.getByText("3 requests this session")).toBeInTheDocument();
    expect(screen.getByText(/3 recorded · 2 ok · 1 error/)).toBeInTheDocument();
  });

  it("updates from the live session log as new requests are recorded", () => {
    renderMcpLive();
    act(() => {
      recordMcpEvent({ method: "tools/call", tool: "get_skills", ok: true, durationMs: 5, at: Date.now() });
    });
    const list = screen.getByRole("list", {
      name: /mcp requests recorded in this browser session/i,
    });
    expect(within(list).getByText("tools/call · get_skills")).toBeInTheDocument();
    expect(screen.getByText("1 request this session")).toBeInTheDocument();
  });

  it("mirrors the tool names declared in api/mcp.ts exactly", () => {
    const source = readFileSync(resolve(process.cwd(), "api/mcp.ts"), "utf8");
    const declared = [...source.matchAll(/server\.tool\(\s*"([a-z_]+)"/g)].map((m) => m[1]);
    expect(declared).toEqual([...MCP_TOOL_NAMES]);
  });
});
