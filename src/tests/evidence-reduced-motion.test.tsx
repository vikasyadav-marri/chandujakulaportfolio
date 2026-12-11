/**
 * Evidence showcases under prefers-reduced-motion — isolated in its own file
 * because framer-motion caches the reduced-motion media state per module
 * instance. All three windows must render their complete static content with
 * no motion wrappers, no dimmed initial states and no scroll-linked styles.
 */

// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PipelineFlow } from "../components/PipelineFlow.tsx";
import { TestReport } from "../components/TestReport.tsx";
import { McpLive } from "../components/McpLive.tsx";
import { clearMcpEvents, recordMcpEvent } from "../lib/mcpEvents.ts";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

beforeEach(() => {
  clearMcpEvents();
});

describe("Evidence showcases reduced motion", () => {
  it("PipelineFlow renders every stage statically with no animation wrappers", () => {
    render(<PipelineFlow />);
    const rails = screen.getAllByRole("list", { name: /steps/i });
    expect(rails).toHaveLength(2);
    for (const rail of rails) {
      expect(rail.getAttribute("style")).toBeNull();
    }
    for (const stage of [
      "HTTP Request",
      "Jakarta Validation",
      "Controller",
      "Service & Mapper",
      "Repository (JPA)",
      "MySQL & Global Errors",
    ]) {
      expect(screen.getByText(stage)).toBeInTheDocument();
    }
  });

  it("TestReport renders its rows with no inline styles at all", () => {
    render(<TestReport />);
    const list = screen.getByRole("list", { name: /documented architecture specifications/i });
    expect(list.querySelector("[style]")).toBeNull();
    expect(screen.getByText("10+ REST APIs")).toBeInTheDocument();
    expect(screen.getByText("SQLi protected")).toBeInTheDocument();
  });

  it("McpLive renders recorded events without any pending entry state", () => {
    recordMcpEvent({ method: "tools/call", tool: "get_profile", ok: true, durationMs: 8, at: Date.now() });
    render(
      <MemoryRouter>
        <McpLive />
      </MemoryRouter>,
    );
    const list = screen.getByRole("list", {
      name: /mcp requests recorded in this browser session/i,
    });
    const row = list.querySelector("li")!;
    expect(row.textContent).toContain("tools/call · get_profile");
    expect(row.getAttribute("style") ?? "").not.toContain("opacity: 0");
  });
});
