import { Fragment, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { profile, statementContent } from "../data/portfolio.ts";

/** The approved statement — profile.valueStatement, split once at module level. */
const STATEMENT_WORDS = profile.valueStatement.split(" ");

/** Words carrying the editorial serif emphasis, matched by content. */
const EMPHASIS = new Set<string>(statementContent.emphasisWords);

/** Identical type treatment for both paths, so nothing reflows between them. */
const HEADING_CLASS =
  "max-w-4xl font-display text-[clamp(1.8rem,4.2vw,3.5rem)] font-semibold leading-[1.24] tracking-tight text-paper";

function Word({
  text,
  index,
  total,
  progress,
  serif,
}: {
  text: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  serif: boolean;
}) {
  const start = index / total;
  const end = Math.min(start + 1.5 / total, 1);
  const opacity = useTransform(progress, [start, end], [0.32, 1]);
  return (
    <motion.span style={{ opacity }} className={serif ? "editorial" : undefined}>
      {text}
    </motion.span>
  );
}

/** Words illuminate one by one as the heading crosses the viewport. */
function ScrollStatement() {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });
  return (
    <h2 ref={ref} className={HEADING_CLASS}>
      {STATEMENT_WORDS.map((text, i) => (
        <Fragment key={`${text}-${i}`}>
          <Word
            text={text}
            index={i}
            total={STATEMENT_WORDS.length}
            progress={scrollYProgress}
            serif={EMPHASIS.has(text)}
          />
          {i < STATEMENT_WORDS.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </h2>
  );
}

/** Reduced motion: the full statement immediately, at final contrast. */
function StaticStatement() {
  return (
    <h2 className={HEADING_CLASS}>
      {STATEMENT_WORDS.map((text, i) => (
        <Fragment key={`${text}-${i}`}>
          <span className={EMPHASIS.has(text) ? "editorial" : undefined}>{text}</span>
          {i < STATEMENT_WORDS.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </h2>
  );
}

/**
 * Editorial statement between the marquee and the proof strip (Phase 4).
 * Copy is the real profile.valueStatement — nothing invented. No scroll
 * transforms under reduced motion, so no JS-driven styles are left behind.
 */
export function Statement() {
  const reduce = useReducedMotion() ?? false;
  return (
    <section className="relative">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <p className="eyebrow mb-6">{statementContent.eyebrow}</p>
        {reduce ? <StaticStatement /> : <ScrollStatement />}
      </div>
    </section>
  );
}
