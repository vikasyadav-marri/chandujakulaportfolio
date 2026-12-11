import { useInView } from "framer-motion";
import type { RefObject } from "react";

interface UseInViewOnceOptions {
  /** Viewport margin, e.g. "-80px". Mirrors the Reveal trigger by default. */
  margin?: `${number}px`;
  /** Fraction of the element that must be visible. */
  amount?: "some" | "all" | number;
}

/**
 * Once-only in-view gate for expensive or timed elements (canvases, timers).
 * Thin wrapper over framer-motion's observer so later phases do not create
 * duplicate IntersectionObserver instances with inconsistent margins.
 */
export function useInViewOnce<T extends Element>(
  ref: RefObject<T | null>,
  { margin = "-80px", amount = "some" }: UseInViewOnceOptions = {},
): boolean {
  return useInView(ref, { once: true, margin, amount });
}
