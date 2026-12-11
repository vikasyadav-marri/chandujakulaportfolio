import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Dev-only middleware that mounts `api/mcp.ts` at `/api/mcp` during `vite dev`,
 * mirroring the Vercel serverless function without requiring `vercel dev`.
 */
function mcpDevPlugin(): Plugin {
  return {
    name: "mcp-dev-api",
    configureServer(server) {
      server.middlewares.use("/api/mcp", async (req, res) => {
        try {
          const mod = (await server.ssrLoadModule("/api/mcp.ts")) as {
            default: (r: unknown, s: unknown) => Promise<void>;
          };

          const chunks: Buffer[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on("data", (c: Buffer) => chunks.push(c));
            req.on("end", resolve);
            req.on("error", reject);
          });
          const raw = Buffer.concat(chunks).toString("utf8");
          let parsedBody: unknown;
          if (raw.length > 0) {
            try {
              parsedBody = JSON.parse(raw);
            } catch {
              parsedBody = raw;
            }
          }

          const vercelReq = Object.assign(req, { body: parsedBody });
          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return vercelRes;
            },
            json(obj: unknown) {
              if (!res.headersSent) {
                res.setHeader("Content-Type", "application/json");
              }
              res.end(JSON.stringify(obj));
              return vercelRes;
            },
          });

          await mod.default(vercelReq, vercelRes);
        } catch (err) {
          console.error("[vite:mcp]", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: "Local MCP dev handler error" }));
          }
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), mcpDevPlugin()],
});
