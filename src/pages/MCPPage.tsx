import { Navbar } from "../components/Navbar.tsx";
import { Footer } from "../components/Footer.tsx";
import { MCPPlayground } from "../components/MCPPlayground.tsx";
import { ThreadLine } from "../components/ThreadLine.tsx";
import { useHashScroll } from "../hooks/useHashScroll.ts";

/** /mcp — MCP Playground page. Shares the same nav + footer as the portfolio. */
export function MCPPage() {
  useHashScroll();
  return (
    <>
      <a
        href="#mcp-hero"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:text-accent-ink"
      >
        Skip to content
      </a>
      <Navbar />
      <ThreadLine />
      <main className="relative">
        <MCPPlayground />
      </main>
      <Footer />
    </>
  );
}
