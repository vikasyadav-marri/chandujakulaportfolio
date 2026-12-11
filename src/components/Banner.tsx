import { useRef } from "react";
import { ArrowDown } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionStyle, type MotionValue } from "framer-motion";
import { bannerContent, profile } from "../data/portfolio.ts";
import { EASE_ENTRANCE, REVEAL_VIEWPORT } from "../lib/motion.ts";

/*
 * Landscape banner — a cinematic breathing space between the engineering
 * showcases and the personal sections.
 *
 * Composition: layered CSS gradients (near-black base, warm horizon glow,
 * cool upper haze), a deterministic box-shadow starfield (single paint, no
 * canvas, no animation loop), blurred milky-way streaks, and three SVG ridge
 * silhouettes. The copy is ordinary semantic text; every decorative layer is
 * aria-hidden.
 *
 * Motion: three depth layers get restrained scroll-linked parallax (sky
 * -8% -> +8%, far ridge +6% -> -2%, near ridge +12% -> -4%) driven by
 * MotionValues, so scrolling costs zero React re-renders. Parallax layers are
 * oversized past the band edges so the drift never exposes a gap. Under
 * reduced motion the transform styles are omitted entirely — the composition
 * renders complete and static; the scroll mappings are disabled, not slowed.
 */

import { FAR_STARS, NEAR_STARS, starShadows } from "../lib/bannerStars.ts";

export function Banner() {
  const bandRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ["start end", "end start"],
  });
  const skyY = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  const farY = useTransform(scrollYProgress, [0, 1], ["6%", "-2%"]);
  const nearY = useTransform(scrollYProgress, [0, 1], ["12%", "-4%"]);

  /* Reduced motion: no transform styles are applied at all — the layers sit
     at their resting offsets, oversized so static framing never clips. */
  const parallax = (value: MotionValue<string>): MotionStyle | undefined =>
    reduce ? undefined : { y: value };

  return (
    <section
      aria-label="From the systems to the person behind them"
      className="relative z-10 px-3 py-6 sm:px-6 md:py-10"
    >
      <div
        ref={bandRef}
        className="relative mx-auto h-[420px] max-w-6xl overflow-hidden rounded-[28px] border border-line bg-ink sm:h-[500px]"
      >
        {/* Sky / starfield — oversized by ±10% so the ±8% drift never clips */}
        <motion.div aria-hidden="true" style={parallax(skyY)} className="absolute inset-x-0 -inset-y-[10%]">
          {/* Cool upper haze */}
          <div className="absolute inset-0 bg-[radial-gradient(72%_52%_at_50%_-8%,rgba(94,102,214,0.12),transparent_68%)]" />
          {/* Star points: deterministic px box-shadows, painted once */}
          <span
            aria-hidden="true"
            className="absolute left-0 top-[4%] block h-[1px] w-[1px]"
            style={{ boxShadow: starShadows(FAR_STARS) }}
          />
          <span
            aria-hidden="true"
            className="absolute left-0 top-[10%] block h-[1px] w-[1px]"
            style={{ boxShadow: starShadows(NEAR_STARS) }}
          />
          {/* Milky-way streaks — blurred gradients, static */}
          <div className="absolute left-[8%] top-[6%] h-24 w-[46%] -rotate-12 rounded-[100%] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(214,222,255,0.10),transparent_70%)] blur-xl" />
          <div className="absolute right-[2%] top-[22%] h-16 w-[38%] rotate-[9deg] rounded-[100%] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(255,236,220,0.07),transparent_70%)] blur-xl" />
        </motion.div>

        {/* Horizon glow — restrained coral/amber warmth at the horizon line */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[38%] bg-[radial-gradient(88%_70%_at_50%_108%,rgba(255,92,92,0.15),rgba(233,162,59,0.05)_42%,transparent_72%)]" />

        {/* Far ridges — container oversized upward so the -2% lift never clips */}
        <motion.div aria-hidden="true" style={parallax(farY)} className="absolute inset-x-0 -top-[10%] bottom-0">
          <svg viewBox="0 0 1000 180" preserveAspectRatio="none" className="absolute bottom-0 h-[42%] w-full">
            <path
              d="M0 118 L64 92 L150 60 L228 74 L318 38 L392 58 L470 30 L560 62 L652 44 L748 82 L826 58 L917 88 L1000 66 L1000 180 L0 180 Z"
              fill="rgba(23,23,28,0.85)"
            />
          </svg>
          <svg viewBox="0 0 1000 140" preserveAspectRatio="none" className="absolute bottom-0 h-[30%] w-full">
            <path
              d="M0 96 L92 70 L176 84 L268 52 L352 76 L470 102 L574 64 L668 88 L776 56 L864 80 L958 62 L1000 74 L1000 140 L0 140 Z"
              fill="rgba(18,18,20,0.95)"
            />
          </svg>
        </motion.div>

        {/* Near ridge — closest layer with a faint cool rim along the skyline */}
        <motion.div aria-hidden="true" style={parallax(nearY)} className="absolute inset-x-0 -top-[14%] bottom-0">
          <svg viewBox="0 0 1000 90" preserveAspectRatio="none" className="absolute bottom-0 h-[18%] w-full">
            <path
              d="M0 62 L118 46 L232 58 L348 34 L458 52 L572 30 L690 50 L808 26 L912 46 L1000 34 L1000 90 L0 90 Z"
              fill="#0A0A0B"
            />
            <path
              d="M0 62 L118 46 L232 58 L348 34 L458 52 L572 30 L690 50 L808 26 L912 46 L1000 34"
              stroke="rgba(151,143,255,0.28)"
              strokeWidth="1.4"
              fill="none"
            />
          </svg>
        </motion.div>

        {/* Copy block — ordinary semantic text over the lower-left field */}
        <div className="absolute inset-x-6 bottom-6 max-w-6xl md:inset-x-10 md:bottom-10">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
            viewport={REVEAL_VIEWPORT}
            transition={{ duration: 0.8, ease: EASE_ENTRANCE }}
          >
            <p className="eyebrow">{bannerContent.eyebrow}</p>
            <p className="mt-3 max-w-2xl font-serif text-2xl italic leading-snug text-paper sm:text-3xl md:text-4xl">
              {bannerContent.quote}
            </p>
            <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted">
              {profile.openTo} · {profile.location}
            </p>
            <a
              href={bannerContent.ctaHref}
              className="btn-ghost mt-5 border border-line text-paper hover:text-accent"
            >
              {bannerContent.ctaLabel} <ArrowDown size={13} aria-hidden="true" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
