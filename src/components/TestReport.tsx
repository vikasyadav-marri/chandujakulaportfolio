import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, FileSearch } from "lucide-react";
import { architectureSpecReport } from "../data/portfolio.ts";
import { EASE_ENTRANCE, REVEAL_VIEWPORT } from "../lib/motion.ts";
import { GlassWindow } from "./GlassWindow.tsx";
import { StatusDot } from "./StatusDot.tsx";

/*
 * Resume-backed architectural specifications for both backend projects.
 * Driven entirely by `architectureSpecReport` in `src/data/portfolio.ts`.
 * No invented metrics, performance claims, or fabricated test runs appear here.
 */

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_ENTRANCE } },
};

/**
 * Static architecture specification window: resume-backed project facts,
 * layer structure, and honest scope limits with no simulated runs.
 */
export function TestReport() {
  const reduce = useReducedMotion() ?? false;
  const { title, subtitle, status, rows, layerSpecs, summaryScope, summaryLimits } =
    architectureSpecReport;

  const list = (
    <ul aria-label="Documented architecture specifications" className="divide-y divide-line">
      {rows.map((row) => {
        const body = (
          <>
            <span className="flex min-w-0 items-baseline gap-2">
              <StatusDot tone={row.tone} className="translate-y-[-1px]" />
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-paper">
                {row.label}
              </span>
            </span>
            <span className="mt-1 block font-mono text-[10.5px] leading-relaxed text-muted">
              {row.detail}
            </span>
          </>
        );
        return (
          <li key={row.label} className="flex items-baseline justify-between gap-4 py-3">
            <span className="min-w-0">
              {reduce ? (
                <span className="block">{body}</span>
              ) : (
                <motion.span
                  variants={rowVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={REVEAL_VIEWPORT}
                  className="block"
                >
                  {body}
                </motion.span>
              )}
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-display text-lg font-semibold tabular-nums text-paper">
                {row.value}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">
                {row.tone === "success" ? (
                  <>
                    <CheckCircle2 size={11} aria-hidden="true" className="text-success" /> verified
                  </>
                ) : (
                  <>
                    <FileSearch size={11} aria-hidden="true" className="text-tech" /> documented
                  </>
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );

  return (
    <GlassWindow title={title} subtitle={subtitle} status={status} controls>
      {list}

      <div className="mt-4 border border-line bg-ink p-3.5 font-mono text-[10.5px] leading-relaxed">
        <p className="mb-2 uppercase tracking-[0.16em] text-muted">Layer responsibilities</p>
        {layerSpecs.map((spec) => (
          <p key={spec.label} className="mt-1">
            <span className="text-tech">{spec.label}</span>{" "}
            <span className="text-muted">— {spec.note}</span>
          </p>
        ))}
      </div>

      <div className="mt-4 space-y-2 border-t border-line pt-3 font-mono text-[10.5px] leading-relaxed text-muted">
        <p>
          <span className="text-paper">Architecture focus:</span> {summaryScope}
        </p>
        <p>
          <span className="text-paper">Honesty note:</span> {summaryLimits}
        </p>
      </div>
    </GlassWindow>
  );
}
