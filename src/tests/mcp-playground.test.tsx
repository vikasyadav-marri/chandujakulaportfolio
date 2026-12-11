/**
 * MCPPlayground error-handling tests.
 *
 * Covers empty-body responses, non-200 responses, malformed JSON, and valid
 * 202 empty notification handling — ensuring the UI surfaces clear status +
 * reason messages instead of throwing "Unexpected end of JSON input".
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MCPPlayground } from "../components/MCPPlayground.tsx";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("MCPPlayground fetch resilience", () => {
  it("shows a clear error when /api/mcp returns 200 with an empty body", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("", {
        status: 200,
        statusText: "OK",
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<MCPPlayground />);
    fireEvent.click(screen.getByRole("button", { name: /connect/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/HTTP 200/i);
    expect(alert).toHaveTextContent(/OK|Empty response body/i);
    expect(alert.textContent).not.toMatch(/Unexpected end of JSON input/i);
  });

  it("shows status code and short reason when /api/mcp returns non-200 with an empty body", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("", {
        status: 404,
        statusText: "Not Found",
      })
    );

    render(<MCPPlayground />);
    fireEvent.click(screen.getByRole("button", { name: /connect/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("HTTP 404: Not Found");
  });

  it("extracts JSON error reason when /api/mcp returns non-200 JSON error", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "CORS: origin not permitted" }), {
        status: 403,
        statusText: "Forbidden",
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<MCPPlayground />);
    fireEvent.click(screen.getByRole("button", { name: /connect/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("HTTP 403: CORS: origin not permitted");
  });

  it("shows a clear error when /api/mcp returns 200 with invalid JSON", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("<!doctype html><html></html>", {
        status: 200,
        statusText: "OK",
        headers: { "Content-Type": "text/html" },
      })
    );

    render(<MCPPlayground />);
    fireEvent.click(screen.getByRole("button", { name: /connect/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("HTTP 200: Invalid JSON response");
  });

  it("connects with 202 empty notification and handles empty-body tool call cleanly", async () => {
    globalThis.fetch = vi.fn().mockImplementation(async (_url, init) => {
      const parsed = JSON.parse(String(init?.body ?? "{}")) as {
        id?: number;
        method?: string;
      };
      if (parsed.method === "initialize") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: parsed.id,
            result: {
              protocolVersion: "2024-11-05",
              serverInfo: { name: "chandu-jakkula-portfolio", version: "1.0.0" },
              capabilities: { tools: {} },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (parsed.method === "notifications/initialized") {
        return new Response(null, { status: 202 });
      }
      if (parsed.method === "tools/list") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: parsed.id,
            result: {
              tools: [
                {
                  name: "get_profile",
                  description: "Profile",
                  inputSchema: { type: "object" },
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      // tools/call -> simulate empty 200 response
      return new Response("", {
        status: 200,
        statusText: "OK",
        headers: { "Content-Type": "application/json" },
      });
    });

    render(<MCPPlayground />);
    fireEvent.click(screen.getByRole("button", { name: /connect/i }));

    await waitFor(() => {
      expect(screen.getByText(/Tools · 1/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /get_profile/i }));
    fireEvent.click(screen.getByRole("button", { name: /call tool/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/HTTP 200/i);
  });
});
