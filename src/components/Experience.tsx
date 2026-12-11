import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import {
  certifications,
  education,
  experience,
  experienceSection,
} from "../data/portfolio.ts";
import type { ExperienceItem } from "../data/portfolio.ts";
import { EASE_ENTRANCE, REVEAL_VIEWPORT } from "../lib/motion.ts";
import { ToolChip } from "./ToolChip.tsx";

/*
 * Education, credentials & experience — editorial two-column layout. Left rail
 * (sticky on desktop only) carries the section head; the right column renders
 * recorded experience (when present), followed by education and certifications
 * in matching cards.
 *
 * Honesty: only resume-backed data renders. When `experience` is empty, no
 * fake work timeline is fabricated. Periods are shown verbatim.
 */

const bulletVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE_ENTRANCE } },
};

function EntryBullets({ bullets }: { bullets: readonly string[] }) {
  const reduce = useReducedMotion() ?? false;
  if (bullets.length === 0) return null;

  if (reduce) {
    return (
      <ul className="mt-4 space-y-2">
        {bullets.map((b) => (
          <li key={b} className="flex gap-3 text-base leading-relaxed text-muted">
            <span aria-hidden="true" className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
            {b}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <motion.ul
      className="mt-4 space-y-2"
      initial="hidden"
      whileInView="visible"
      viewport={REVEAL_VIEWPORT}
      transition={{ staggerChildren: 0.06 }}
    >
      {bullets.map((b) => (
        <motion.li
          key={b}
          variants={bulletVariants}
          className="flex gap-3 text-base leading-relaxed text-muted"
        >
          <span aria-hidden="true" className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
          {b}
        </motion.li>
      ))}
    </motion.ul>
  );
}

function EntryCard({ item }: { item: ExperienceItem }) {
  return (
    <article className="relative border border-line bg-ink p-6 md:p-8">
      <div className="flex flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between">
        <h3 className="font-display text-2xl font-bold text-paper">
          {item.role}{" "}
          <span className="font-normal text-muted">—</span>{" "}
          {item.link ? (
            <a
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-baseline gap-1 underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              {item.org}
              <ArrowUpRight size={16} aria-hidden="true" className="translate-y-[2px]" />
            </a>
          ) : (
            <span>{item.org}</span>
          )}
        </h3>
        <p className="font-mono text-xs text-muted">{item.location}</p>
      </div>
      <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-accent">{item.period}</p>
      <EntryBullets bullets={item.bullets} />
      {item.tech.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${item.org} tech`}>
          {item.tech.map((t) => (
            <li key={t}>
              <ToolChip name={t} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function Experience() {
  const reduce = useReducedMotion() ?? false;
  const reducedEntry = (item: ExperienceItem) => (
    <div className="relative pl-10">
      <NodeDot reduce />
      <EntryCard item={item} />
    </div>
  );

  return (
    <section
      id="experience"
      aria-label="Education and certifications"
      className="relative z-10 border-t border-line bg-ink-2"
    >
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left rail — sticky only where viewport space allows it */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <p className="eyebrow">{experienceSection.eyebrow}</p>
              <h2 className="title mt-3">
                {experienceSection.title}{" "}
                <span className="editorial text-accent">{experienceSection.emphasis}</span>
              </h2>
              <p className="lede mt-5">{experienceSection.description}</p>
              <p className="mt-5 hidden font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted lg:block">
                B.Tech CSE · {certifications.length}{" "}
                {certifications.length === 1 ? "certification" : "certifications"}
              </p>
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-7">
            {experience.length > 0 && (
              <div className="mb-10">
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                  Professional experience
                </h3>
                <ol className="relative mt-5 space-y-6">
                  <span
                    aria-hidden="true"
                    className="absolute bottom-6 left-[7px] top-2 w-px bg-line"
                  />
                  {experience.map((item) =>
                    reduce ? (
                      <li key={`${item.org}-${item.period}`}>{reducedEntry(item)}</li>
                    ) : (
                      <motion.li
                        key={`${item.org}-${item.period}`}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={REVEAL_VIEWPORT}
                        transition={{ duration: 0.6, ease: EASE_ENTRANCE }}
                      >
                        {reducedEntry(item)}
                      </motion.li>
                    ),
                  )}
                </ol>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-full border border-line bg-ink p-6 md:p-8">
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                  Education
                </h3>
                <p className="mt-4 font-display text-xl font-bold text-paper">
                  {education.degree}
                </p>
                <p className="mt-1 text-base text-muted">{education.school}</p>
                <p className="mt-1 font-mono text-xs text-muted">{education.location}</p>
                <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-accent">
                  {education.period}
                </p>
                <EntryBullets bullets={education.bullets} />
              </div>

              <div className="h-full border border-line bg-ink p-6 md:p-8">
                <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                  Certifications
                </h3>
                <ul className="mt-4 space-y-2">
                  {certifications.map((c) => (
                    <li key={c} className="flex gap-3 text-base text-paper">
                      <span aria-hidden="true" className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                      {c}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 font-mono text-xs text-muted">
                  {experienceSection.certificationsNote}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Timeline node reveal — a pure dot; decorative and hidden from AT. */
function NodeDot({ reduce, index = 0 }: { reduce?: boolean; index?: number }) {
  if (reduce) {
    return (
      <span
        aria-hidden="true"
        className="absolute left-0 top-8 h-[15px] w-[15px] rounded-full border border-line-strong bg-ink-2"
      >
        <span className="absolute left-1/2 top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
      </span>
    );
  }
  return (
    <motion.span
      aria-hidden="true"
      initial={{ scale: 0, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: 0.45, delay: 0.1 + index * 0.05, ease: EASE_ENTRANCE }}
      className="absolute left-0 top-8 h-[15px] w-[15px] rounded-full border border-line-strong bg-ink-2"
    >
      <span className="absolute left-1/2 top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
    </motion.span>
  );
}
