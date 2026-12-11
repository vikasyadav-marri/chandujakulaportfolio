# MCP Integration Report

## Architecture

This portfolio exposes a live Model Context Protocol (MCP) server at `/api/mcp` using `@modelcontextprotocol/sdk` v1.32.1 with Streamable HTTP transport in stateless mode (`sessionIdGenerator: undefined`). The server runs as a Vercel Serverless Function (`api/mcp.ts`) and reads strictly from `src/data/portfolio.ts`.

## Endpoint

| Property | Value |
|---|---|
| URL | `https://chandu-jakkula.vercel.app/api/mcp` (replace with final deployed URL) |
| Method | `POST` |
| Protocol | MCP Streamable HTTP (JSON-RPC 2.0) |
| Content-Type | `application/json` |

## Available Tools

- `get_profile`: Returns Chandu Jakkula's public identity, role, location, email, phone, and contact links.
- `get_experience`: Returns education details (`JNTUH University College of Engineering, Manthani`) and Oracle Cloud certification.
- `list_projects`: Summary of `library-management-system` and `banking-management-system`.
- `get_project_details`: Full case-study depth for `library-management-system` or `banking-management-system`.
- `get_skills`: Resume-backed skill groups (`Backend`, `Database`, `Architecture`, `Tools`, `CS Fundamentals`) and engineering capabilities.
- `get_certifications`: Certification list.

## Client Configuration

```json
{
  "mcpServers": {
    "chandu-jakkula-portfolio": {
      "type": "http",
      "url": "https://chandu-jakkula.vercel.app/api/mcp"
    }
  }
}
```
