import { skillGroups, skillsSection } from "../data/portfolio.ts";
import { SectionHead } from "./SectionHead.tsx";
import { Reveal } from "./Reveal.tsx";
import { ToolChip } from "./ToolChip.tsx";

/*
 * Skills showcase — grouped cards with live brand-mark chips (S7).
 * One card per `skillGroups` key, in data order; the count badge and the
 * totals are derived from the same source, never hand-typed. Every tool uses
 * the shared ToolChip: real brand marks where they exist, clean text-only
 * chips where they don't. No proficiency bars, percentages or star ratings —
 * the grouping is the argument.
 */

const entranceDelay = (i: number) => (i % 2) * 0.08;

export function Skills() {
  const groups = Object.entries(skillGroups);
  const totalTools = groups.reduce((sum, [, items]) => sum + items.length, 0);

  return (
    <section id="skills" aria-label="Skills" className="relative z-10 border-t border-line bg-ink-2">
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <SectionHead
          eyebrow={skillsSection.eyebrow}
          title={skillsSection.title}
          description={skillsSection.description}
          aside={
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted tabular-nums">
              {groups.length} groups · {totalTools} technologies
            </p>
          }
        />

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          {groups.map(([group, items], i) => (
            <Reveal key={group} delay={entranceDelay(i)}>
              <article className="card card-interactive h-full p-6 md:p-8">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="eyebrow text-accent">{group}</h3>
                  <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                    {String(items.length).padStart(2, "0")}
                  </span>
                </div>
                <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${group} tools`}>
                  {items.map((tool) => (
                    <li key={tool}>
                      <ToolChip name={tool} />
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
