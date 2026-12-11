import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronRight,
  Code2,
  Database,
  Layers,
  Server,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { capabilities, engineeringSection } from "../data/portfolio.ts";
import type { Capability } from "../data/portfolio.ts";
import { cn } from "../lib/cn.ts";
import { EASE_ENTRANCE, EASE_FILM, REVEAL_VIEWPORT } from "../lib/motion.ts";
import { SectionHead } from "./SectionHead.tsx";

/*
 * Engineering — capability map in request-flow order. Every stage, technique
 * and project link comes from `capabilities` in src/data/portfolio.ts.
 * Full ARIA tabs pattern: roving tabindex, ArrowUp/Down, Home/End.
 */

const CAPABILITY_ICONS: Record<string, LucideIcon> = {
  apis: Server,
  architecture: Layers,
  persistence: Database,
  validation: ShieldCheck,
  fundamentals: Code2,
};

const PANEL_ID = "capability-panel";

function tabId(id: string): string {
  return `capability-tab-${id}`;
}

export function Engineering() {
  const reduce = useReducedMotion() ?? false;
  const [activeId, setActiveId] = useState(capabilities[0].id);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeIndex = Math.max(
    0,
    capabilities.findIndex((c) => c.id === activeId),
  );
  const active: Capability = capabilities[activeIndex] ?? capabilities[0];

  const select = (index: number) => {
    const next = capabilities[(index + capabilities.length) % capabilities.length];
    setActiveId(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      select(activeIndex + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(activeIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0);
    } else if (event.key === "End") {
      event.preventDefault();
      select(capabilities.length - 1);
    }
  };

  return (
    <section id="engineering" aria-label="Engineering approach" className="relative z-10 border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <SectionHead
          eyebrow={engineeringSection.eyebrow}
          title={engineeringSection.title}
          emphasis={engineeringSection.emphasis}
          description={engineeringSection.description}
        />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Workflow rail / tablist */}
          <div className="relative lg:col-span-5">
            <span
              aria-hidden="true"
              className="absolute bottom-6 left-[27px] top-6 w-px bg-line"
            />
            {!reduce && (
              <motion.span
                aria-hidden="true"
                className="absolute left-[27px] top-6 w-px origin-top bg-accent"
                initial={false}
                animate={{ height: `${((activeIndex + 0.5) / capabilities.length) * 100}%` }}
                transition={{ duration: 0.5, ease: EASE_FILM }}
              />
            )}
            {reduce && (
              <span
                aria-hidden="true"
                className="absolute left-[27px] top-6 w-px bg-accent"
                style={{ height: `${((activeIndex + 0.5) / capabilities.length) * 100}%` }}
              />
            )}

            <div
              role="tablist"
              aria-label="Engineering capabilities"
              aria-orientation="vertical"
              onKeyDown={onKeyDown}
              className="relative flex flex-col gap-2"
            >
              {capabilities.map((c, i) => {
                const selected = c.id === activeId;
                const Icon = CAPABILITY_ICONS[c.id] ?? Server;
                return (
                  <motion.div
                    key={c.id}
                    initial={reduce ? false : { opacity: 0, y: 16 }}
                    whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                    viewport={REVEAL_VIEWPORT}
                    transition={{ duration: 0.55, delay: i * 0.06, ease: EASE_ENTRANCE }}
                  >
                    <button
                      ref={(el) => {
                        tabRefs.current[c.id] = el;
                      }}
                      type="button"
                      role="tab"
                      id={tabId(c.id)}
                      aria-selected={selected}
                      aria-controls={PANEL_ID}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setActiveId(c.id)}
                      className={cn(
                        "group relative flex w-full items-center gap-3 border px-4 py-3 text-left transition-colors",
                        selected
                          ? "border-accent bg-ink-3 text-paper"
                          : "border-line bg-ink text-muted hover:border-line-strong hover:text-paper",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "font-mono text-[10px] tracking-[0.18em]",
                          selected ? "text-accent" : "text-muted",
                        )}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <Icon
                        size={15}
                        aria-hidden="true"
                        className={cn("shrink-0", selected ? "text-accent" : "text-muted")}
                      />
                      <span className="flex-1 font-mono text-sm uppercase tracking-[0.12em]">
                        {c.name}
                      </span>
                      <ChevronRight
                        size={15}
                        aria-hidden="true"
                        className={cn(
                          "shrink-0 transition-transform duration-300",
                          selected ? "translate-x-0.5 text-accent" : "group-hover:translate-x-0.5",
                        )}
                      />
                    </button>
                  </motion.div>
                );
              })}
            </div>
            <p className="mt-4 font-mono text-[10.5px] leading-relaxed text-muted">
              {engineeringSection.railNote}
            </p>
          </div>

          {/* Detail panel */}
          <div className="lg:col-span-7">
            <div
              role="tabpanel"
              id={PANEL_ID}
              aria-labelledby={tabId(active.id)}
              className="relative h-full overflow-hidden border border-line bg-ink-2 p-6 md:p-8"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-paper/20 to-transparent"
              />
              <motion.div
                key={active.id}
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_ENTRANCE }}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                  Stage {String(activeIndex + 1).padStart(2, "0")} · {String(capabilities.length).padStart(2, "0")}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-paper md:text-3xl">
                  {active.name}
                </h3>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted">{active.summary}</p>

                <h4 className="mt-7 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                  Techniques
                </h4>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {active.techniques.map((t) => (
                    <li key={t} className="icon-chip">
                      {t}
                    </li>
                  ))}
                </ul>

                <h4 className="mt-7 font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
                  Demonstrated in
                </h4>
                <ul className="mt-3 divide-y divide-line">
                  {active.projects.map((p) => (
                    <li key={p.slug}>
                      <a
                        href={`#project-${p.slug}`}
                        className="group flex items-start justify-between gap-4 py-3"
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-display text-lg font-bold text-paper transition-colors group-hover:text-accent">
                            {p.title}
                            <ArrowUpRight
                              size={15}
                              aria-hidden="true"
                              className="text-accent transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            />
                          </span>
                          <span className="mt-1 block text-sm leading-relaxed text-muted">
                            {p.note}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
