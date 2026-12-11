import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { blurUp, entrance, REVEAL_VIEWPORT } from "../lib/motion.ts";

interface RevealProps {
  children: ReactNode;
  /** Seconds to wait before the entrance starts. */
  delay?: number;
  className?: string;
}

/**
 * Cinematic scroll entrance — opacity + y + a short blur settle.
 * Fires once, slightly before the element enters the viewport.
 *
 * Reduced motion: content renders immediately in its final visible state
 * (no transform, no blur, no waiting for an animation to finish).
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={REVEAL_VIEWPORT}
      variants={blurUp}
      transition={entrance(delay)}
    >
      {children}
    </motion.div>
  );
}
