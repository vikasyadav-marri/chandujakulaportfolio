/**
 * MCP Server — Vercel Serverless Function
 * Endpoint: /api/mcp  (POST)
 *
 * Protocol: Model Context Protocol (MCP) Streamable HTTP — stateless mode.
 * Each invocation instantiates a fresh McpServer + transport (required for
 * serverless; never share instances across requests).
 *
 * Security: CORS enforced, request-size capped, per-invocation isolation.
 * All data served is public portfolio data from src/data/portfolio.ts.
 * No API keys, no file-system access, no environment secrets exposed.
 *
 * Rate limiting: NOT enforced in-process (serverless instances share no
 * memory). Per-IP enforcement requires platform-level protection
 * (Vercel WAF / external rate-limit service) — see MCP_INTEGRATION_REPORT.md.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Portfolio data — imported from the canonical single source of truth.
// No data is invented; everything is backed by the resume or linked repos.
// ---------------------------------------------------------------------------
// Note: .js extension is required for Node ESM after @vercel/node compiles
// TypeScript files (.ts -> .js) when package.json has "type": "module".
import {
  profile,
  experience,
  education,
  certifications,
  skillGroups,
  featuredProjects,
  moreProjects,
  capabilities,
  proofMetrics,
} from "../src/data/portfolio.js";

// ---------------------------------------------------------------------------
// Security helpers
// ---------------------------------------------------------------------------

/** Vercel adds x-vercel-forwarded-for; plain Origin is still reliable for CORS. */
function isAllowedOrigin(origin: string | undefined, host?: string): boolean {
  if (!origin) return true; // Server-to-server calls (MCP Inspector, curl)
  if (host && (origin === `https://${host}` || origin === `http://${host}`)) {
    return true; // Same-origin requests on any Vercel preview or production domain
  }
  const allowed = [
    /^https:\/\/chandu-jakkula\.vercel\.app$/,
    /^https:\/\/chandujakulaportfolio(-[a-z0-9-]+)?\.vercel\.app$/,
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
    // MCP Inspector development endpoint
    /^https:\/\/inspector\.modelcontextprotocol\.io$/,
  ];
  return allowed.some((re) => re.test(origin));
}

function setCORSHeaders(req: VercelRequest, res: VercelResponse): void {
  const origin = req.headers["origin"] as string | undefined;
  const host = req.headers["host"] as string | undefined;
  if (isAllowedOrigin(origin, host)) {
    res.setHeader("Access-Control-Allow-Origin", origin ?? "*");
  } else {
    res.setHeader("Access-Control-Allow-Origin", "null");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Accept, mcp-session-id, mcp-protocol-version"
  );
  res.setHeader("Access-Control-Max-Age", "86400");
}

// ---------------------------------------------------------------------------
// Tool implementations — pure functions over the portfolio data
// ---------------------------------------------------------------------------

function buildServer(): McpServer {
  const server = new McpServer({
    name: profile.mcpServerName,
    version: "1.0.0",
  });

  // Transport/protocol errors are logged server-side (captured in Vercel
  // logs) and are never forwarded to the client. The SDK's Protocol base
  // class carries the hook; the public McpServer type does not expose it.
  const withErrorHandler = server as unknown as {
    onerror?: (error: Error) => void;
  };
  withErrorHandler.onerror = (err: Error) => {
    console.error("[mcp] server error:", err);
  };

  // ── get_profile ───────────────────────────────────────────────────────────
  server.tool(
    "get_profile",
    `Returns ${profile.name}'s public identity: name, role, location, headline, value statement, and contact links.`,
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              name: profile.name,
              role: profile.role,
              location: profile.location,
              headline: profile.headline,
              valueStatement: profile.valueStatement,
              email: profile.email,
              phone: profile.phone,
              openTo: profile.openTo,
              links: {
                github: profile.links.github,
                linkedin: profile.links.linkedin,
                resume: `${profile.canonicalUrl}/resume.pdf`,
              },
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // ── get_experience ────────────────────────────────────────────────────────
  server.tool(
    "get_experience",
    "Returns recorded experience (if any), education details, and certifications.",
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              experience: experience.map((e) => ({
                period: e.period,
                role: e.role,
                org: e.org,
                location: e.location,
                highlights: e.bullets,
                tech: e.tech,
                ...(e.link ? { link: e.link } : {}),
              })),
              education: {
                school: education.school,
                location: education.location,
                degree: education.degree,
                period: education.period,
                highlights: education.bullets,
              },
              certifications,
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // ── list_projects ─────────────────────────────────────────────────────────
  server.tool(
    "list_projects",
    "Returns a summary list of all projects — both featured case studies and additional projects. Use get_project_details for full depth on any slug.",
    {
      filter: z
        .enum(["all", "featured", "more"])
        .optional()
        .default("all")
        .describe("Which project tier to return."),
    },
    async ({ filter }) => {
      const featured =
        filter !== "more"
          ? featuredProjects.map((p) => ({
              slug: p.slug,
              title: p.title,
              tier: "featured",
              problem: p.problem,
              tech: p.tech,
              github: p.github,
              ...(p.demo ? { demo: p.demo } : {}),
            }))
          : [];

      const more =
        filter !== "featured"
          ? moreProjects.map((p) => ({
              slug: p.slug,
              title: p.title,
              tier: "more",
              desc: p.desc,
              tech: p.tech,
              github: p.github,
            }))
          : [];

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                total: featured.length + more.length,
                projects: [...featured, ...more],
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // ── get_project_details ───────────────────────────────────────────────────
  server.tool(
    "get_project_details",
    "Returns full case-study depth for a single project: problem, approach, verified-by evidence, technical decisions, trade-offs, and links.",
    {
      slug: z
        .string()
        .min(1)
        .max(64)
        .describe(
          "Project slug from list_projects — e.g. 'library-management-system', 'banking-management-system'."
        ),
    },
    async ({ slug }) => {
      const featured = featuredProjects.find((p) => p.slug === slug);
      if (featured) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  slug: featured.slug,
                  title: featured.title,
                  tier: "featured",
                  problem: featured.problem,
                  approach: featured.approach,
                  verifiedBy: featured.verifiedBy,
                  contribution: featured.contribution,
                  technicalDecisions: featured.decisions,
                  tradeoffs: featured.tradeoffs,
                  tech: featured.tech,
                  github: featured.github,
                  ...(featured.demo
                    ? {
                        demo: featured.demo,
                        demoNote: featured.demoNote,
                      }
                    : {}),
                },
                null,
                2
              ),
            },
          ],
        };
      }

      const more = moreProjects.find((p) => p.slug === slug);
      if (more) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  slug: more.slug,
                  title: more.title,
                  tier: "more",
                  description: more.desc,
                  verifiedBy: more.verifiedBy,
                  tech: more.tech,
                  github: more.github,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Project slug "${slug}" not found. Use list_projects to see available slugs.`,
          },
        ],
      };
    }
  );

  // ── get_skills ────────────────────────────────────────────────────────────
  server.tool(
    "get_skills",
    "Returns resume-backed skills grouped by category, engineering capabilities with linked projects, and proof metrics.",
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              skillGroups,
              engineeringCapabilities: capabilities.map((c) => ({
                id: c.id,
                name: c.name,
                summary: c.summary,
                techniques: c.techniques,
                demonstratedIn: c.projects.map((p) => ({
                  slug: p.slug,
                  title: p.title,
                  note: p.note,
                })),
              })),
              proofMetrics: proofMetrics.map((m) => ({
                value: m.display,
                label: m.label,
                source: m.source,
              })),
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // ── get_certifications ────────────────────────────────────────────────────
  server.tool(
    "get_certifications",
    "Returns the list of professional certifications held.",
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              certifications,
              note: "Credential documents available on request.",
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // ── Resource: profile overview ────────────────────────────────────────────
  server.resource(
    "profile-overview",
    "portfolio://profile",
    async () => ({
      contents: [
        {
          uri: "portfolio://profile",
          mimeType: "text/plain",
          text: `${profile.name} — ${profile.role}
Location: ${profile.location}
${profile.headline}

${profile.valueStatement}

Open to: ${profile.openTo}
Email: ${profile.email}
GitHub: ${profile.links.github}
LinkedIn: ${profile.links.linkedin}`,
        },
      ],
    })
  );

  // ── Prompt: portfolio evaluator ───────────────────────────────────────────
  server.prompt(
    "portfolio-evaluator",
    `Generates a structured prompt for evaluating ${profile.name}'s portfolio for a given role.`,
    {
      role: z
        .string()
        .optional()
        .default(profile.role)
        .describe("The role you're evaluating the portfolio against."),
    },
    async ({ role }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `You are evaluating ${profile.name}'s portfolio for the role of ${role}.

Use the available MCP tools to gather data:
1. Call get_profile to understand identity and positioning.
2. Call get_experience to review education and certifications.
3. Call list_projects to see the full project scope.
4. Call get_project_details for the projects.
5. Call get_skills to assess technical depth.

Then provide:
- Alignment summary: where the candidate's background fits ${role}
- Strongest evidence: concrete resume-backed details (APIs, architecture layers, SQL safety)
- Gaps to probe: areas to discuss in a technical interview
- Questions to ask: 2–3 targeted technical questions based on what you found

Be precise and cite tool results. Avoid generic praise.`,
          },
        },
      ],
    })
  );

  return server;
}

// ---------------------------------------------------------------------------
// Vercel handler
// ---------------------------------------------------------------------------

function sendJson(res: VercelResponse, status: number, body: unknown): void {
  if (res.writableEnded) return;
  if (!res.headersSent) {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
  }
  res.end(JSON.stringify(body));
}

function sendJsonRpcError(
  res: VercelResponse,
  status: number,
  code: number,
  message: string
): void {
  sendJson(res, status, {
    jsonrpc: "2.0",
    error: { code, message },
    id: null,
  });
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  try {
    // CORS preflight
    if (req.method === "OPTIONS") {
      setCORSHeaders(req, res);
      res.statusCode = 204;
      res.end();
      return;
    }

    setCORSHeaders(req, res);

    // Only POST is the MCP protocol method
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method not allowed. MCP requires POST." });
      return;
    }

    // Request-size guard (~512 KB)
    const contentLength = parseInt(req.headers["content-length"] ?? "0", 10);
    if (contentLength > 512_000) {
      sendJson(res, 413, { error: "Request entity too large." });
      return;
    }

    // Origin check for browser-origin requests
    const origin = req.headers["origin"] as string | undefined;
    const host = req.headers["host"] as string | undefined;
    if (origin && !isAllowedOrigin(origin, host)) {
      sendJson(res, 403, { error: "CORS: origin not permitted for this endpoint." });
      return;
    }

    const server = buildServer();

    // Stateless mode with direct JSON responses: avoids SSE ReadableStream
    // buffering/truncation issues in serverless while keeping Streamable HTTP
    // semantics (202 Accepted for notifications, application/json for RPC).
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    await server.connect(transport);

    const parsedBody =
      req.body !== undefined && req.body !== ""
        ? Buffer.isBuffer(req.body)
          ? req.body.toString("utf8")
          : req.body
        : undefined;

    // handleRequest accepts the Node.js IncomingMessage / ServerResponse.
    // Vercel's req/res are compatible with Node's http module.
    await transport.handleRequest(req as never, res as never, parsedBody);

    if (!res.writableEnded) {
      sendJsonRpcError(res, 500, -32603, "Empty response from MCP transport");
    }
  } catch (err) {
    // Log diagnostics server-side; always return a JSON-RPC error body so
    // the client never receives an empty response.
    console.error("[mcp] unhandled error:", err);
    sendJsonRpcError(res, 500, -32603, "Internal server error");
  }
}
