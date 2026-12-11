import { ArrowUpRight, FlaskConical } from "lucide-react";
import { moreProjects } from "../data/portfolio.ts";
import { Reveal } from "./Reveal.tsx";

/** Compact grid for the remaining six projects. */
export function MoreProjects() {
  return (
    <section id="more" aria-label="More projects" className="relative z-10 border-t border-line">
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            03 · More projects
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-paper md:text-4xl">
            Also shipped.
          </h2>
        </Reveal>
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {moreProjects.map((p, i) => (
            <li key={p.title}>
              <Reveal delay={Math.min(i * 0.06, 0.3)}>
                <article id={`project-${p.slug}`} className="group flex h-full scroll-mt-24 flex-col border border-line bg-ink-2 p-6 transition-transform duration-300 hover:-translate-y-1">
                  <h3 className="font-display text-xl font-bold text-paper">
                    <a
                      href={p.github}
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors group-hover:text-accent"
                      aria-label={`${p.title} on GitHub`}
                    >
                      {p.title}
                      <ArrowUpRight
                        size={16}
                        aria-hidden="true"
                        className="ml-1 inline text-accent"
                      />
                    </a>
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{p.desc}</p>
                  <p className="mt-4 flex gap-2 font-mono text-xs text-muted">
                    <FlaskConical size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                    <span>{p.verifiedBy}</span>
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${p.title} tech`}>
                    {p.tech.map((t) => (
                      <li
                        key={t}
                        className="border border-line px-2 py-1 font-mono text-xs text-muted"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
