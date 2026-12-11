import {
  experience,
  featuredProjects,
  moreProjects,
  skillGroups,
} from "../data/portfolio.ts";

/** Central timing for the two counter-scrolling marquee rows (seconds). */
export const MARQUEE_TIMING = { rowOneSeconds: 60, rowTwoSeconds: 70 } as const;

/** Every technology the portfolio actually claims — deduped, source order. */
export function marqueeTechnologies(): string[] {
  const pool = [
    ...Object.values(skillGroups).flat(),
    ...featuredProjects.flatMap((p) => p.tech),
    ...moreProjects.flatMap((p) => p.tech),
    ...experience.flatMap((e) => e.tech),
  ];
  return Array.from(new Set(pool));
}

const TECHNOLOGY_POOL = marqueeTechnologies();

/** The pool split into two balanced rows, interleaved for even widths. */
export const MARQUEE_ROWS: [string[], string[]] = (() => {
  const first: string[] = [];
  const second: string[] = [];
  TECHNOLOGY_POOL.forEach((name, i) => (i % 2 === 0 ? first : second).push(name));
  return [first, second];
})();
