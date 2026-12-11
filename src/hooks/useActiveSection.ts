import { useEffect, useState } from "react";

/**
 * Tracks which of the given section ids currently crosses the reading band
 * (a thin strip around the middle of the viewport). One IntersectionObserver,
 * no per-scroll React work; ids that are not in the DOM are skipped, so the
 * hook is a no-op on routes without those sections (/mcp).
 */
export function useActiveSection(ids: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    for (const el of targets) observer.observe(el);
    return () => observer.disconnect();
  }, [ids]);

  return active;
}
