/**
 * Deterministic star layers for the landscape banner. Pure helpers, exported
 * for tests: no canvas, no loops — the field paints once via box-shadows.
 */

export interface StarSpec {
  x: number;
  y: number;
  a: number;
  spread: boolean;
}

/** Deterministic PRNG so the star field is identical on every run. */
export function seededStars(count: number, seed: number): StarSpec[] {
  let state = seed >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  return Array.from({ length: count }, () => ({
    x: next() * 1100,
    y: next() * 280,
    a: 0.22 + next() * 0.6,
    spread: next() > 0.82,
  }));
}

/** Box-shadow offsets take px lengths only — the band clips anything wider. */
export function starShadows(stars: StarSpec[]): string {
  return stars
    .map(
      (r) =>
        `${r.x.toFixed(0)}px ${r.y.toFixed(0)}px 0 ${r.spread ? "1px" : "0"} rgba(244,242,237,${r.a.toFixed(2)})`,
    )
    .join(", ");
}

export const FAR_STARS = seededStars(52, 20261017);
export const NEAR_STARS = seededStars(26, 20261018);
