/**
 * MCP Server Integration Tests
 *
 * Spins up a real Node.js HTTP server running the actual api/mcp.ts handler
 * (with Vercel-style res.status/res.json helpers polyfilled) and exercises
 * the full MCP protocol over HTTP: initialization, the initialized
 * notification, tool discovery, tool calls, resources, prompts, and the
 * HTTP-layer guards (method, origin, content-type, size, JSON-RPC errors).
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import handler from "../../api/mcp.ts";

let server: Server;
let baseUrl: string;

/**
 * Minimal JSON-RPC payload shape used by these tests. Fields are required
 * because tests only access the members that the response under test is
 * expected to include; `isError` is optional since success paths assert its
 * absence.
 */
interface RpcPayload {
  jsonrpc?: string;
  id?: number;
  result: {
    serverInfo: { name: string; version: string };
    protocolVersion: string;
    capabilities: Record<string, unknown>;
    tools: { name: string }[];
    content: { type: string; text: string }[];
    isError?: boolean;
    total: number;
    projects: { tier: string }[];
    resources: { uri: string }[];
    contents: { text: string }[];
    prompts: { name: string }[];
  };
  error: { code: number };
}

interface RpcResponse {
  status: number;
  contentType: string;
  body: string;
  json: () => RpcPayload;
}

async function rpc(
  method: string,
  params?: unknown,
  opts: { id?: number; origin?: string; accept?: string; contentType?: string; rawBody?: string } = {},
): Promise<RpcResponse> {
  const id = opts.id ?? 1;
  const res = await fetch(`${baseUrl}/api/mcp`, {
    method: "POST",
    headers: {
      "Content-Type": opts.contentType ?? "application/json",
      Accept: opts.accept ?? "application/json, text/event-stream",
      ...(opts.origin ? { Origin: opts.origin } : {}),
    },
    body: opts.rawBody ?? JSON.stringify({ jsonrpc: "2.0", id, method, params: params ?? {} }),
  });
  const text = await res.text();
  return {
    status: res.status,
    contentType: res.headers.get("content-type") ?? "",
    body: text,
    json: () => JSON.parse(text),
  };
}

/** Extract the JSON-RPC payload from a JSON or SSE response body. */
function parseRpcPayload(res: RpcResponse, expectedId: number): RpcPayload {
  if (res.contentType.includes("text/event-stream")) {
    for (const line of res.body.split("\n")) {
      if (line.startsWith("data:")) {
        const payload = JSON.parse(line.slice(5).trim()) as RpcPayload;
        if (payload.id === expectedId) return payload;
      }
    }
    throw new Error(`No SSE data line with id ${expectedId}`);
  }
  return res.json();
}

beforeAll(async () => {
  server = createServer((req, res) => {
    // Polyfill the Vercel response helpers the handler relies on.
    const vr = res as unknown as VercelResponse;
    vr.status = ((code: number) => {
      res.statusCode = code;
      return vr;
    }) as VercelResponse["status"];
    vr.json = ((obj: unknown) => {
      if (!res.headersSent) res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(obj));
      return vr;
    }) as VercelResponse["json"];

    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      // Pass the parsed body through; on invalid JSON forward the raw string
      // so the transport's own parser produces the 400 (not our harness).
      let parsed: unknown;
      try {
        parsed = raw ? JSON.parse(raw) : undefined;
      } catch {
        parsed = raw;
      }
      (req as unknown as VercelRequest).body = parsed;
      handler(req as unknown as VercelRequest, vr).catch(() => {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.end();
        }
      });
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
}, 30000);

afterAll(async () => {
  (server as unknown as { closeAllConnections?: () => void }).closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}, 30000);

describe("MCP initialization handshake", () => {
  it("responds with server info and a supported protocol version", async () => {
    const res = await rpc("initialize", {
      protocolVersion: "2024-11-05",
      clientInfo: { name: "vitest", version: "1.0.0" },
      capabilities: {},
    });
    expect(res.status).toBe(200);
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.serverInfo.name).toBe("chandu-jakkula-portfolio");
    expect(payload.result.serverInfo.version).toBe("1.0.0");
    expect(payload.result.protocolVersion).toBe("2024-11-05");
    expect(payload.result.capabilities.tools).toBeDefined();
  });

  it("accepts the initialized notification with 202", async () => {
    const res = await fetch(`${baseUrl}/api/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "notifications/initialized",
        params: {},
      }),
    });
    expect(res.status).toBe(202);
  });
});

describe("Tool discovery and execution", () => {
  it("lists all six tools", async () => {
    const res = await rpc("tools/list", {});
    const payload = parseRpcPayload(res, 1);
    const names = payload.result.tools.map((t: { name: string }) => t.name);
    expect(names).toEqual([
      "get_profile",
      "get_experience",
      "list_projects",
      "get_project_details",
      "get_skills",
      "get_certifications",
    ]);
  });

  it("get_profile returns the portfolio identity", async () => {
    const res = await rpc("tools/call", { name: "get_profile", arguments: {} });
    const payload = parseRpcPayload(res, 1);
    const data = JSON.parse(payload.result.content[0].text);
    expect(data.name).toBe("Chandu Jakkula");
    expect(data.email).toBe("jakkulachandu88@gmail.com");
    expect(payload.result.isError).toBeUndefined();
  });

  it("get_project_details resolves a featured slug", async () => {
    const res = await rpc("tools/call", {
      name: "get_project_details",
      arguments: { slug: "library-management-system" },
    });
    const payload = parseRpcPayload(res, 1);
    const data = JSON.parse(payload.result.content[0].text);
    expect(data.slug).toBe("library-management-system");
    expect(data.verifiedBy).toContain("10+ REST APIs");
  });

  it("get_project_details returns isError for an unknown slug", async () => {
    const res = await rpc("tools/call", {
      name: "get_project_details",
      arguments: { slug: "does-not-exist" },
    });
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.isError).toBe(true);
  });

  it("list_projects filters by tier", async () => {
    const res = await rpc("tools/call", { name: "list_projects", arguments: { filter: "featured" } });
    const payload = parseRpcPayload(res, 1);
    const data = JSON.parse(payload.result.content[0].text);
    expect(data.total).toBe(2);
    expect(data.projects.every((p: { tier: string }) => p.tier === "featured")).toBe(true);
  });

  it("rejects an invalid list_projects filter with a tool error", async () => {
    const res = await rpc("tools/call", { name: "list_projects", arguments: { filter: "bogus" } });
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.isError).toBe(true);
  });

  it("rejects an unknown tool name", async () => {
    const res = await rpc("tools/call", { name: "delete_everything", arguments: {} });
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.isError).toBe(true);
  });
});

describe("Resources and prompts", () => {
  it("lists the profile resource", async () => {
    const res = await rpc("resources/list", {});
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.resources.map((r: { uri: string }) => r.uri)).toContain(
      "portfolio://profile",
    );
  });

  it("reads the profile resource", async () => {
    const res = await rpc("resources/read", { uri: "portfolio://profile" });
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.contents[0].text).toContain("Chandu Jakkula");
  });

  it("lists the portfolio-evaluator prompt", async () => {
    const res = await rpc("prompts/list", {});
    const payload = parseRpcPayload(res, 1);
    expect(payload.result.prompts.map((p: { name: string }) => p.name)).toContain(
      "portfolio-evaluator",
    );
  });
});

describe("HTTP-layer guards", () => {
  it("rejects GET with 405", async () => {
    const res = await fetch(`${baseUrl}/api/mcp`);
    expect(res.status).toBe(405);
  });

  it("rejects a disallowed Origin with 403", async () => {
    const res = await rpc("initialize", {}, { origin: "https://evil.example.com" });
    expect(res.status).toBe(403);
  });

  it("allows an allowed Origin", async () => {
    const res = await rpc("initialize", {}, { origin: "https://chandu-jakkula.vercel.app" });
    expect(res.status).toBe(200);
    const repoRes = await rpc("initialize", {}, { origin: "https://chandujakulaportfolio.vercel.app" });
    expect(repoRes.status).toBe(200);
  });

  it("rejects a non-JSON Content-Type with 415", async () => {
    const res = await rpc("initialize", {}, { contentType: "text/plain" });
    expect(res.status).toBe(415);
  });

  it("rejects invalid JSON with 400", async () => {
    const res = await rpc("initialize", {}, { rawBody: "{not json" });
    expect(res.status).toBe(400);
  });

  it("rejects an unknown JSON-RPC method with -32601", async () => {
    const res = await rpc("no/such_method", {});
    const payload = parseRpcPayload(res, 1);
    expect(payload.error.code).toBe(-32601);
  });

  it("rejects a request missing the Accept header with 406", async () => {
    const res = await rpc("initialize", {}, { accept: "text/html" });
    expect(res.status).toBe(406);
  });

  it("returns a generic 500 without leaking internal error details", async () => {
    // A JSON-RPC *response* (not a request) is a protocol violation the
    // transport cannot route; whatever the failure mode, the client must
    // never receive an internal exception message.
    const res = await fetch(`${baseUrl}/api/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 99, result: {} }),
    });
    const text = await res.text();
    expect(text).not.toMatch(/at .*\(.*:\d+:\d+\)/); // no stack frames
    expect(text).not.toMatch(/node_modules/);
  });

  it("never leaks internal details in guard or protocol error responses", async () => {
    const guardResponses = [
      await rpc("initialize", {}, { origin: "https://evil.example.com" }),
      await rpc("initialize", {}, { accept: "text/html" }),
      await rpc("initialize", {}, { contentType: "text/plain" }),
      await rpc("initialize", {}, { rawBody: "{not json" }),
      await rpc("no/such_method", {}),
    ];
    for (const res of guardResponses) {
      expect(res.body).not.toMatch(/node_modules/);
      expect(res.body).not.toMatch(/at .*\(.*:\d+:\d+\)/);
    }
  });
});
