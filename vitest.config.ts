import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.{ts,tsx}"],
    setupFiles: ["src/tests/setup.ts"],
    globals: false,
    environmentOptions: {
      jsdom: {
        pretendToBeVisual: true,
      },
    },
    // Allow importing .ts extensions as used in the api handler
    server: {
      deps: {
        // treat @modelcontextprotocol/sdk as external (ESM)
        external: [/node_modules/],
      },
    },
  },
  resolve: {
    // allow *.ts imports without extension stripping
    extensions: [".ts", ".tsx", ".js"],
  },
});
