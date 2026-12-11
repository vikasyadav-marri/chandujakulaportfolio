# Chandu Jakkula — Java Backend Developer Portfolio

React 18 + TypeScript + Vite + Tailwind CSS v4 + Framer Motion + Lucide +
React Three Fiber (WebGL hero, lazy-loaded). Single data file:
`src/data/portfolio.ts`.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc -b + vite build → dist/
npm run preview  # serve dist/
npm run lint     # eslint
npm test         # vitest run
```

## Sections

Hero (WebGL backend atlas) → Proof → Featured work (2 backend case studies with
drawer detail views) → Engineering capability map → Architecture & MCP
evidence → Education + Certifications → Skills → About → Contact.

**Route `/mcp`** — MCP Playground: live interactive interface to the portfolio
MCP server (connection panel, tool catalogue, tool explorer, JSON viewer,
client config snippets).

## MCP Server

Endpoint: `/api/mcp` — Model Context Protocol, Streamable HTTP, stateless.

```bash
curl -X POST https://chandujakulaportfolio.vercel.app/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_profile","arguments":{}}}'
```

Tools: `get_profile`, `get_experience`, `list_projects`, `get_project_details`,
`get_skills`, `get_certifications`. All read-only, backed by `src/data/portfolio.ts`.

See [`MCP_INTEGRATION_REPORT.md`](./MCP_INTEGRATION_REPORT.md) for full docs.

## Notes

- The 3D atlas (`AtlasScene.tsx`) lazy-loads after first paint and unmounts
  off-screen; reduced-motion and no-WebGL get a static SVG map
  (`AtlasStatic.tsx`). three.js ships in a separate deferred chunk.
- Every claim matches `public/resume.pdf`. The project covers
  (`public/projects/*.webp`) are clean architectural diagrams he can replace
  with screenshots later.
- Portrait lives at `public/chandu.webp` and resume lives at `public/resume.pdf`.

## Deploy (Vercel)

1. Push the repo to GitHub.
2. Vercel → New Project → import the repo (framework preset: Vite).
3. Build command `npm run build`, output dir `dist/` (defaults work).
4. `vercel.json` configures the `api/mcp` serverless function (30s timeout)
   and SPA rewrites so `/mcp` client-side route works on direct load.
5. No env vars needed. All portfolio data is public.
