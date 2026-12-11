import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { smoothScrollTo } from "../lib/smoothScroll.ts";

/**
 * Scrolls to the hash target after route changes — react-router does not
 * scroll to anchors natively. No hash in the location → back to top.
 *
 * Uses the managed smooth scroller when one is running (homepage, motion
 * allowed) and falls back to native scrolling everywhere else (/mcp,
 * reduced motion, or if smooth scrolling failed to initialize).
 */
export function useHashScroll() {
  const location = useLocation();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      // Wait a frame so the destination route has rendered.
      const raf = requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (!el) return;
        const immediate = Boolean(reduce);
        if (!smoothScrollTo(el, { immediate })) {
          el.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
        }
      });
      return () => cancelAnimationFrame(raf);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location, reduce]);
}
