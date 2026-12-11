/**
 * Shared motion language for the cinematic design system.
 *
 * Two easing presets:
 * - EASE_FILM     — cinematic layer: intro, sweeping titles, stage motion, windows.
 * - EASE_ENTRANCE — standard entrance layer: reveals, cards, staggered content.
 *
 * Components must import these instead of redefining bezier values locally.
 */

import type { Transition, Variants } from "framer-motion";

/** Cinematic easing — heavy, filmic settle. */
export const EASE_FILM = [0.16, 1, 0.3, 1] as const;

/** Standard entrance easing — soft, fast settle for scroll reveals. */
export const EASE_ENTRANCE = [0.22, 1, 0.36, 1] as const;

/** Shared durations (seconds). */
export const DURATION = {
  /** standard scroll-reveal entrance */
  reveal: 0.9,
  /** small UI transitions (hover, overlays) */
  quick: 0.35,
  /** fast feedback (buttons, chips) */
  fast: 0.25,
} as const;

/** Viewport trigger for scroll entrances — fires once, slightly before entry. */
export const REVEAL_VIEWPORT = { once: true, margin: "-80px" } as const;

/** Entrance geometry shared by blur-in reveals. */
export const REVEAL = { distance: 28, blur: 8 } as const;

/** Build a transition for the standard entrance easing. */
export function entrance(delay = 0, duration: number = DURATION.reveal): Transition {
  return { duration, delay, ease: EASE_ENTRANCE };
}

/** Build a transition for the cinematic easing. */
export function film(delay = 0, duration: number = DURATION.reveal): Transition {
  return { duration, delay, ease: EASE_FILM };
}

/**
 * Hidden/visible pair for the blur-in entrance. The completed state drops the
 * blur filter (transitionEnd) so no permanent filter stays on the compositor.
 */
export const blurUp: Variants = {
  hidden: { opacity: 0, y: REVEAL.distance, filter: `blur(${REVEAL.blur}px)` },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transitionEnd: { filter: "none" },
  },
};
