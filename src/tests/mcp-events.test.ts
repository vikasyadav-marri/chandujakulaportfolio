/**
 * MCP session event log — records real request metadata only: method, tool
 * name, outcome, measured duration, timestamp. Never arguments, responses or
 * error text; bounded; recorder failures can never break a request.
 */

import { beforeEach, describe, expect, it } from "vitest";
import {
  clearMcpEvents,
  getMcpEvents,
  MCP_EVENT_LIMIT,
  recordMcpEvent,
  subscribeMcpEvents,
  trackMcpRequest,
} from "../lib/mcpEvents.ts";

beforeEach(() => {
  clearMcpEvents();
});

describe("MCP session event log", () => {
  it("records the outcome around the wrapped request and rethrows errors untouched", async () => {
    const value = await trackMcpRequest("tools/call", "get_profile", async () => 42);
    expect(value).toBe(42);

    const failure = new Error("network down");
    await expect(
      trackMcpRequest("tools/call", "get_skills", async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);

    const events = getMcpEvents();
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ method: "tools/call", tool: "get_profile", ok: true });
    expect(events[1]).toMatchObject({ method: "tools/call", tool: "get_skills", ok: false });
    for (const event of events) {
      expect(Number.isFinite(event.durationMs)).toBe(true);
      expect(event.durationMs).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(event.at)).toBe(true);
    }
  });

  it("records only minimal metadata — never arguments, responses or error text", async () => {
    await trackMcpRequest("tools/call", "get_profile", async () => ({
      content: [{ text: "SENSITIVE_PAYLOAD" }],
    }));
    const failure = new Error("SENSITIVE_ERROR");
    await expect(
      trackMcpRequest("tools/call", "get_skills", async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);

    const [first, second] = getMcpEvents();
    expect(Object.keys(first).sort()).toEqual(["at", "durationMs", "id", "method", "ok", "tool"]);
    expect(JSON.stringify([first, second])).not.toContain("SENSITIVE");
  });

  it("bounds the log to the newest MCP_EVENT_LIMIT events", () => {
    for (let i = 0; i < MCP_EVENT_LIMIT + 5; i++) {
      recordMcpEvent({ method: "tools/list", ok: true, durationMs: i, at: Date.now() });
    }
    const events = getMcpEvents();
    expect(events).toHaveLength(MCP_EVENT_LIMIT);
    expect(events[0].durationMs).toBe(5);
    expect(events[events.length - 1].durationMs).toBe(MCP_EVENT_LIMIT + 4);
    expect(events[events.length - 1].id - events[0].id).toBe(MCP_EVENT_LIMIT - 1);
  });

  it("notifies subscribers and survives a throwing listener", () => {
    let notified = 0;
    const unsubscribe = subscribeMcpEvents(() => {
      notified += 1;
      throw new Error("listener bug");
    });

    recordMcpEvent({ method: "initialize", ok: true, durationMs: 1, at: Date.now() });
    expect(notified).toBe(1);

    unsubscribe();
    recordMcpEvent({ method: "initialize", ok: true, durationMs: 1, at: Date.now() });
    expect(notified).toBe(1);
  });

  it("clears the log and notifies", () => {
    recordMcpEvent({ method: "initialize", ok: true, durationMs: 1, at: Date.now() });
    let notified = 0;
    const unsubscribe = subscribeMcpEvents(() => {
      notified += 1;
    });
    clearMcpEvents();
    expect(getMcpEvents()).toHaveLength(0);
    expect(notified).toBe(1);
    unsubscribe();
  });
});
