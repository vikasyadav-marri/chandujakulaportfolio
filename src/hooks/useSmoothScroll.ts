import { useEffect } from "react";
import { attachSmoothAnchorHandler, initSmoothScroll } from "../lib/smoothScroll.ts";

/**
 * Homepage-only smooth scrolling (Phase 4). Mounted by App — never by the
 * /mcp route, so the playground keeps native scrolling. Never initializes
 * under prefers-reduced-motion: scrolling stays immediate and native.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dispose = initSmoothScroll();
    const detach = attachSmoothAnchorHandler();
    return () => {
      detach();
      dispose();
    };
  }, []);
}
