import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Variants } from "framer-motion";
import { pipelineIllustration, type PipelineStage } from "../data/portfolio.ts";
import { EASE_ENTRANCE, REVEAL_VIEWPORT } from "../lib/motion.ts";
import { GlassWindow } from "./GlassWindow.tsx";

/*
 * Library Management System request architecture — explicitly labelled as an
 * illustration, never a live execution. Every stage name and annotation is
 * sourced from `pipelineIllustration` in `src/data/portfolio.ts`.
 */

const railVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.14 } },
};

const nodeVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_ENTRANCE } },
};

const connectorVariants: Variants = {
  hidden: { opacity: 0, scale: 0.3 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.45, ease: EASE_ENTRANCE } },
};

const CONNECTOR_CLASS =
  "ml-4 h-6 w-px shrink-0 bg-line-strong lg:ml-0 lg:h-px lg:w-8 lg:self-center";

function Connector({ reduce }: { reduce: boolean }) {
  if (reduce) return <span aria-hidden="true" className={CONNECTOR_CLASS} />;
  return <motion.span aria-hidden="true" variants={connectorVariants} className={CONNECTOR_CLASS} />;
}

function StageNode({ stage, reduce }: { stage: PipelineStage; reduce: boolean }) {
  const body = (
    <>
      <span className="flex items-baseline gap-2">
        <span className="font-mono text-[10px] tracking-[0.18em] text-accent">{stage.step}</span>
        <span className="font-display text-sm font-semibold text-paper">{stage.title}</span>
      </span>
      <span className="mt-1.5 block font-mono text-[10.5px] leading-relaxed text-muted">
        {stage.detail}
      </span>
      {stage.chips && (
        <span className="mt-2 flex flex-wrap gap-1.5">
          {stage.chips.map((chip) => (
            <span
              key={chip}
              className="border border-tech/40 bg-tech/10 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-tech"
            >
              {chip}
            </span>
          ))}
        </span>
      )}
      {stage.note && (
        <span className="mt-2 block border-t border-line pt-2 font-mono text-[9.5px] leading-relaxed text-muted">
          {stage.note}
        </span>
      )}
    </>
  );

  if (reduce) {
    return <span className="block flex-1 border border-line bg-ink p-3.5">{body}</span>;
  }
  return (
    <motion.span variants={nodeVariants} className="block flex-1 border border-line bg-ink p-3.5">
      {body}
    </motion.span>
  );
}

function Rail({
  label,
  stages,
  reduce,
  continueFromPrevious = false,
}: {
  label: string;
  stages: readonly PipelineStage[];
  reduce: boolean;
  /** First node of the second rail continues the numbering flow. */
  continueFromPrevious?: boolean;
}) {
  const nodes = stages.map((stage, i) => (
    <li key={stage.title} className="flex flex-col lg:flex-1 lg:flex-row lg:items-stretch">
      {(i > 0 || continueFromPrevious) && <Connector reduce={reduce} />}
      <StageNode stage={stage} reduce={reduce} />
    </li>
  ));

  return (
    <div className="mt-5 first:mt-0">
      <p className="eyebrow mb-3">{label}</p>
      {reduce ? (
        <ol aria-label={`${label} steps`} className="flex flex-col lg:flex-row lg:items-stretch">
          {nodes}
        </ol>
      ) : (
        <motion.ol
          aria-label={`${label} steps`}
          variants={railVariants}
          initial="hidden"
          whileInView="visible"
          viewport={REVEAL_VIEWPORT}
          className="flex flex-col lg:flex-row lg:items-stretch"
        >
          {nodes}
        </motion.ol>
      )}
    </div>
  );
}

/**
 * Spring Boot request architecture window — the documented layered flow,
 * explicitly labelled as an illustration (no runtime state, no fake run).
 */
export function PipelineFlow() {
  const reduce = useReducedMotion() ?? false;

  return (
    <GlassWindow
      title={pipelineIllustration.title}
      subtitle={pipelineIllustration.subtitle}
      status={pipelineIllustration.status}
      controls
      headerAside={
        <a
          href={pipelineIllustration.linkHref}
          className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.18em] text-accent transition-opacity hover:opacity-70"
        >
          Case study <ArrowUpRight size={11} aria-hidden="true" />
        </a>
      }
    >
      <div className="dot-grid rounded-lg border border-line p-4 md:p-5">
        <Rail label="API & service path" stages={pipelineIllustration.requestPath} reduce={reduce} />
        <Rail
          label="Persistence & error handling"
          stages={pipelineIllustration.persistencePath}
          reduce={reduce}
          continueFromPrevious
        />
      </div>
      <p className="mt-3 font-mono text-[10px] leading-relaxed text-muted">
        {pipelineIllustration.footerNote}
      </p>
    </GlassWindow>
  );
}
