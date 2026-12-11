import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import type { FeaturedProject } from "../data/portfolio.ts";
import { pauseSmoothScroll } from "../lib/smoothScroll.ts";

interface CaseStudyDrawerProps {
  project: FeaturedProject | null;
  onClose: () => void;
}

/** Accessible case-study drawer: focus trap-lite, Esc, overlay dismiss, scroll lock. */
export function CaseStudyDrawer({ project, onClose }: CaseStudyDrawerProps) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!project) return;
    prevFocus.current = document.activeElement;
    document.body.style.overflow = "hidden";
    pauseSmoothScroll(true);
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      pauseSmoothScroll(false);
      if (prevFocus.current instanceof HTMLElement) prevFocus.current.focus();
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-ink/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        initial={reduce ? false : { x: 48, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-full w-full max-w-2xl flex-col border-l border-line bg-ink"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4 md:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Case study — {project.title}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex h-10 w-10 items-center justify-center border border-line text-paper transition-colors hover:border-accent hover:text-accent"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-8 md:px-8">
          <h2 id="case-study-title" className="font-display text-3xl font-bold text-paper md:text-4xl">
            {project.title}
          </h2>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Problem
          </h3>
          <p className="mt-3 text-base leading-relaxed text-paper">{project.problem}</p>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            My contribution
          </h3>
          <p className="mt-3 text-base leading-relaxed text-muted">{project.contribution}</p>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Key implementation decisions
          </h3>
          <ul className="mt-3 space-y-2">
            {project.decisions.map((d) => (
              <li key={d} className="flex gap-3 text-base leading-relaxed text-muted">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                {d}
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Evaluation &amp; verification
          </h3>
          <p className="mt-3 font-mono text-sm leading-relaxed text-muted">{project.verifiedBy}</p>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Challenges &amp; trade-offs
          </h3>
          <ul className="mt-3 space-y-2">
            {project.tradeoffs.map((t) => (
              <li key={t} className="flex gap-3 text-base leading-relaxed text-muted">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                {t}
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Stack
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {project.tech.map((t) => (
              <li key={t} className="border border-line px-3 py-1 font-mono text-xs text-muted">
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3 pb-4">
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-accent px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.12em] text-accent-ink hover:brightness-110"
              >
                Live demo <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-line px-5 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-paper transition-colors hover:border-accent hover:text-accent"
            >
              GitHub <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          {project.demoNote && (
            <p className="font-mono text-xs text-muted">{project.demoNote}</p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
