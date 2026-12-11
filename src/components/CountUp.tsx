import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

interface CountUpProps {
  end: number;
  display: string;
}

/** Count up once when visible. Respects reduced-motion (shows final value). */
export function CountUp({ end, display }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const suffix = display.endsWith("+") ? "+" : display.endsWith("%") ? "%" : "";
  const format = (n: number) =>
    (n >= 1000 ? Math.round(n).toLocaleString("en-US") : String(Math.round(n))) + suffix;

  const [text, setText] = useState(display);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setText(display);
      return;
    }
    let raf = 0;
    const duration = 1200;
    const start = performance.now();
    setText(format(0));
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // easeOutCubic — cheap, no layout work
      const eased = 1 - Math.pow(1 - p, 3);
      setText(format(end * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setText(display);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <span ref={ref} aria-label={display}>
      {text}
    </span>
  );
}
