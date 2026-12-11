import { about, aboutSection, profile } from "../data/portfolio.ts";
import { Reveal } from "./Reveal.tsx";

/*
 * About — the person section. Editorial split title, carefully spaced body
 * copy, and the role objective quoted once as a pull-quote. The facts grid
 * stays data-driven from `about.facts`.
 */
export function About() {
  return (
    <section id="about" aria-label="About" className="relative z-10 border-t border-line bg-ink">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 py-24 md:py-32 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Reveal>
            <p className="eyebrow">{aboutSection.eyebrow}</p>
            <h2 className="title mt-3">
              {aboutSection.title}{" "}
              <span className="editorial text-accent">{aboutSection.emphasis}</span>
            </h2>
          </Reveal>
          <div className="mt-8 space-y-5">
            {about.intro.map((para, i) => (
              <Reveal key={para.slice(0, 24)} delay={Math.min(i * 0.06, 0.12)}>
                <p className="max-w-2xl text-lg leading-relaxed text-muted">{para}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.16}>
            <blockquote className="mt-8 max-w-2xl border-l-2 border-accent pl-5">
              <p className="text-lg leading-relaxed text-muted">
                {aboutSection.quotePrefix}
                <span className="editorial text-2xl text-accent">
                  {aboutSection.quoteEmphasis}
                </span>
                {aboutSection.quoteSuffix}
              </p>
            </blockquote>
          </Reveal>
          <Reveal delay={0.2}>
            <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {about.facts.map((f) => (
                <div key={f.label} className="border-l-2 border-accent pl-4">
                  <dt className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
                    {f.label}
                  </dt>
                  <dd className="mt-1 text-base text-paper">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={0.1} className="lg:col-span-5">
          <figure>
            <div className="overflow-hidden rounded-2xl border border-line bg-ink-2">
              <img
                src={profile.portrait}
                alt={profile.portraitAlt}
                width={800}
                height={843}
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 font-mono text-xs tracking-[0.08em] text-muted">
              {profile.name} — {profile.role}
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
