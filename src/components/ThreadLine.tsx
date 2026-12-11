import { useEffect, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { sectionIds } from "../data/portfolio.ts";

/**
 * Signature element: a thin vertical thread fixed behind content.
 * Fills with scroll progress (amber) and lights one node per section.
 * Mobile: left edge; desktop: centre. Decorative → aria-hidden.
 */
export function ThreadLine() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 20 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = sectionIds.indexOf(
              (entry.target as HTMLElement).id as (typeof sectionIds)[number],
            );
            if (idx >= 0) setActive(idx);
          }
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  const n = sectionIds.length;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-y-0 left-5 z-0 md:left-1/2 md:-translate-x-1/2"
    >
      {/* track */}
      <div className="absolute inset-y-0 left-0 w-px bg-line" />
      {/* progress fill */}
      {reduce ? (
        <div className="absolute inset-y-0 left-0 w-px bg-accent/40" />
      ) : (
        <motion.div
          className="absolute inset-y-0 left-0 w-px origin-top bg-accent"
          style={{ scaleY: progress }}
        />
      )}
      {/* nodes — one per section */}
      {sectionIds.map((id, i) => {
        const top = `${8 + (i / Math.max(1, n - 1)) * 84}%`;
        const isActive = i === active;
        return (
          <div
            key={id}
            style={{ top }}
            className={`absolute left-0 h-2 w-2 -translate-x-[3.5px] rounded-full transition-colors duration-300 ${
              isActive ? "bg-accent" : "bg-line"
            }`}
          />
        );
      })}
    </div>
  );
}
