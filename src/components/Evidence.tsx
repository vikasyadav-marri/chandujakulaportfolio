import { evidenceSection } from "../data/portfolio.ts";
import { SectionHead } from "./SectionHead.tsx";
import { Reveal } from "./Reveal.tsx";
import { PipelineFlow } from "./PipelineFlow.tsx";
import { TestReport } from "./TestReport.tsx";
import { McpLive } from "./McpLive.tsx";

/**
 * Evidence band — three technical windows between the capability map and
 * education/credentials: the documented Spring Boot request architecture
 * (labelled illustration), the resume-backed architecture specifications, and
 * the MCP observability window (real browser-session requests, empty until used).
 */
export function Evidence() {
  return (
    <section
      id="evidence"
      aria-label="Engineering architecture"
      className="relative z-10 border-t border-line"
    >
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <SectionHead
          eyebrow={evidenceSection.eyebrow}
          title={evidenceSection.title}
          emphasis={evidenceSection.emphasis}
          description={evidenceSection.description}
        />
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Reveal className="lg:col-span-12">
            <PipelineFlow />
          </Reveal>
          <Reveal delay={0.06} className="lg:col-span-7">
            <TestReport />
          </Reveal>
          <Reveal delay={0.12} className="lg:col-span-5">
            <McpLive />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
