/**
 * Public MCP tool names served by `api/mcp.ts`.
 *
 * Mirrored here as data for UI surfaces (hero preview window, homepage
 * observability showcase). `mcp-live.test.tsx` asserts every name still
 * matches a `server.tool(...)` declaration in the actual API file, so this
 * list cannot drift from the implementation.
 */
export const MCP_TOOL_NAMES = [
  "get_profile",
  "get_experience",
  "list_projects",
  "get_project_details",
  "get_skills",
  "get_certifications",
] as const;
