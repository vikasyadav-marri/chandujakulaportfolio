import { useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, BookOpen, FlaskConical } from "lucide-react";
import type { ReactNode } from "react";
import { featuredProjects, featuredSection } from "../data/portfolio.ts";
import type { FeaturedProject } from "../data/portfolio.ts";
import { Reveal } from "./Reveal.tsx";
import { CaseStudyDrawer } from "./CaseStudyDrawer.tsx";

/*
 * Featured-work stage.
 *
 * The visual frame is a "stage": the project's conceptual illustration sits in
 * a chrome-framed window that tilts a few degrees toward the pointer (mouse
 * only, spring-damped, disabled under reduced motion). One interaction
 * channel only — no idle loop, no scroll-linked rotation, nothing competing
 * with the case-study controls. Images are infographics, not screenshots;
 * the chrome bar says so, and the alt text matches.
 */

/** Repository path shown in the stage frame header. */
function repoPath(github: string): string {
  return github.replace("https://github.com/", "");
}

function StageFrame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4.5, -4.5]), {
    stiffness: 60,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5, 5]), {
    stiffness: 60,
    damping: 18,
  });

  return (
    <div
      ref={ref}
      className={className}
      style={{ perspective: "1200px" }}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

function FeaturedCard({
  project,
  index,
  onOpenStudy,
}: {
  project: FeaturedProject;
  index: number;
  onOpenStudy: (p: FeaturedProject) => void;
}) {
  const flip = index % 2 === 1;
  const wide = index === 0;

  return (
    <Reveal>
      <article
        id={`project-${project.slug}`}
        aria-label={`${project.title} case summary`}
        className="group grid scroll-mt-24 grid-cols-1 gap-0 border border-line bg-ink-2 shadow-(--shadow-card) transition-transform duration-300 hover:-translate-y-1 hover:shadow-(--shadow-card-hover) lg:grid-cols-12"
      >
        {/* Stage */}
        <div className={`relative ${wide ? "lg:col-span-8" : "lg:col-span-7"} ${flip ? "lg:order-2" : ""}`}>
          <StageFrame className="h-full">
            <div className="flex h-full flex-col overflow-hidden border-b border-line bg-ink lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-3 border-b border-line bg-ink-2 px-4 py-2.5">
                <span className="glass-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="truncate font-mono text-[10px] text-muted">
                  {repoPath(project.github)}
                </span>
                <span className="ml-auto shrink-0 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted">
                  Conceptual illustration
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenStudy(project)}
                aria-label={`Open ${project.title} case study`}
                className="relative block w-full flex-1 cursor-pointer text-left"
              >
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  width={1200}
                  height={675}
                  loading="lazy"
                  decoding="async"
                  className="zoom-img aspect-video w-full object-cover"
                />
                <span className="case-cue absolute bottom-4 left-4 inline-flex items-center gap-1 bg-ink px-3 py-2 font-mono text-xs uppercase tracking-[0.14em] text-accent">
                  <BookOpen size={14} aria-hidden="true" /> Read case study
                </span>
              </button>
            </div>
          </StageFrame>
        </div>

        {/* Copy */}
        <div className={`flex flex-col justify-center p-6 md:p-8 ${wide ? "lg:col-span-4" : "lg:col-span-5"} ${flip ? "lg:order-1" : ""}`}>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            0{index + 1} / 0{featuredProjects.length} — Case study
          </p>
          <h3 className="mt-2 font-display text-3xl font-bold tracking-tight text-paper">
            {project.title}
          </h3>
          <p className="mt-4 text-base leading-relaxed text-paper">
            <span className="text-muted">Problem: </span>
            {project.problem}
          </p>
          <p className="mt-3 line-clamp-4 text-base leading-relaxed text-muted">
            {project.approach}
          </p>

          <p className="mt-4 flex gap-2 font-mono text-xs leading-relaxed text-muted">
            <FlaskConical size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
            <span>{project.verifiedBy}</span>
          </p>

          <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${project.title} tech stack`}>
            {project.tech.slice(0, 6).map((t) => (
              <li key={t} className="border border-line px-3 py-1 font-mono text-xs text-muted">
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenStudy(project)}
              className="magnetic inline-flex items-center gap-2 bg-accent px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.12em] text-accent-ink hover:brightness-110"
            >
              <BookOpen size={14} aria-hidden="true" /> Case study
            </button>
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-line px-5 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-paper transition-colors hover:border-accent hover:text-accent"
              >
                Live demo <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
            <a
              href={project.github}
              target="_blank"
              rel="noreferrer"
              aria-label={`${project.title} on GitHub`}
              className="inline-flex items-center gap-2 border border-line px-5 py-2.5 font-mono text-xs uppercase tracking-[0.12em] text-paper transition-colors hover:border-accent hover:text-accent"
            >
              GitHub <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          {project.demoNote && (
            <p className="mt-2 font-mono text-xs text-muted">{project.demoNote}</p>
          )}
        </div>
      </article>
    </Reveal>
  );
}

export function FeaturedWork() {
  const [selected, setSelected] = useState<FeaturedProject | null>(null);

  return (
    <section id="work" aria-label="Featured work" className="relative z-10">
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            {featuredSection.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-paper md:text-5xl">
            {featuredSection.title}
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            {featuredSection.description}
          </p>
        </Reveal>
        <div className="mt-12 space-y-8">
          {featuredProjects.map((p, i) => (
            <FeaturedCard key={p.slug} project={p} index={i} onOpenStudy={setSelected} />
          ))}
        </div>
      </div>
      <CaseStudyDrawer project={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
