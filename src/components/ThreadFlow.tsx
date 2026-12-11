import { ChevronRight } from "lucide-react";
import { bankingFlowStages } from "../data/portfolio.ts";
import { Reveal } from "./Reveal.tsx";

/** Banking operations flow — animated horizontal flow, scrollable on mobile. */
export function ThreadFlow() {
  return (
    <Reveal>
      <div className="mt-6 border border-line bg-ink p-4">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Core operations flow
        </p>
        <ol
          aria-label="Core operations: Account Creation to Transaction History"
          className="flex items-center gap-1 overflow-x-auto pb-2"
        >
          {bankingFlowStages.map((stage, i) => (
            <li key={stage} className="flex shrink-0 items-center gap-1">
              <span className="border border-line bg-ink-2 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-paper">
                {stage}
              </span>
              {i < bankingFlowStages.length - 1 && (
                <ChevronRight size={14} aria-hidden="true" className="shrink-0 text-accent" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}
