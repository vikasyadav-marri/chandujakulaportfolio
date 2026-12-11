import { Suspense, lazy, useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, Github, Linkedin, Mail } from "lucide-react";
import { heroContent, profile } from "../data/portfolio.ts";
import { useIntro } from "../hooks/introContext.ts";
import { cn } from "../lib/cn.ts";
import { EASE_FILM } from "../lib/motion.ts";
import { AtlasErrorBoundary, AtlasFallback } from "./AtlasStatic.tsx";
import type { AtlasHover } from "./AtlasScene.tsx";
import { Starfield } from "./Starfield.tsx";
import { ToolMark } from "./ToolMark.tsx";
import {
  EvidenceThreadWindow,
  McpPreviewWindow,
  RetrievalPipelineWindow,
  TestReportWindow,
} from "./hero/HeroWindows.tsx";

const AtlasCanvas = lazy(() => import("./AtlasScene.tsx"));

/* Hero — cinematic composition.
   Layering: near-black backdrop + restrained coral horizon + cool core →
   Starfield → copy + Atlas → floating evidence windows → grain.
   Entrance choreography is driven by the intro's `entered` state (Phase 2):
   status pill → headline words (blur-settle) → focus rotator → paragraph →
   CTAs → socials/tool marks → windows → scroll cue. Reduced motion renders
   the final state immediately; scroll-linked motion is gated off. */

const phrases = heroContent.rotatorPhrases;

const heroTools = heroContent.tools;

/** Headline word: cinematic blur-settle (reference H2), gated on the handover. */
function Word({
  children,
  delay,
  show,
  reduce,
  className,
}: {
  children: ReactNode;
  delay: number;
  show: boolean;
  reduce: boolean;
  className?: string;
}) {
  return (
    <motion.span
      className={cn("inline-block pb-[0.06em] align-bottom will-change-transform", className)}
      initial={reduce ? false : { opacity: 0, y: "0.32em", filter: "blur(12px)", scale: 1.03 }}
      animate={
        reduce
          ? undefined
          : show
            ? { opacity: 1, y: "0em", filter: "blur(0px)", scale: 1, transitionEnd: { filter: "none" } }
            : undefined
      }
      transition={{ duration: 1.4, delay, ease: EASE_FILM }}
    >
      {children}
    </motion.span>
  );
}

/**
 * Rotating focus phrase whose container width glides to fit each phrase, so
 * the line never jumps. Static under reduced motion; the animated set is
 * aria-hidden and announced once as plain text instead of on every swap.
 */
function Rotator({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [widths, setWidths] = useState<number[]>([]);
  const measure = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduce || !active) return;
    const read = () => {
      const kids = measure.current?.children;
      if (kids) setWidths(Array.from(kids, (k) => (k as HTMLElement).offsetWidth));
    };
    read();
    document.fonts?.ready.then(read).catch(() => {});
    window.addEventListener("resize", read);
    const id = window.setInterval(() => setI((v) => (v + 1) % phrases.length), 2300);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("resize", read);
    };
  }, [reduce, active]);

  if (reduce) return <span className="text-accent">{phrases[0]}</span>;

  return (
    <>
      <span className="sr-only">Focus areas: {phrases.join(", ").toLowerCase()}.</span>
      <span
        ref={measure}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 whitespace-nowrap"
      >
        {phrases.map((p) => (
          <span key={p} className="absolute whitespace-nowrap">
            {p}
          </span>
        ))}
      </span>
      <motion.span
        aria-hidden="true"
        className="relative inline-block h-[1.4em] min-w-[1ch] overflow-hidden align-bottom"
        animate={{ width: widths[i] ?? "auto" }}
        transition={{ duration: 0.5, ease: EASE_FILM }}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={phrases[i]}
            initial={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
            animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
            exit={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
            transition={{ duration: 0.5, ease: EASE_FILM }}
            className="absolute left-0 top-0 whitespace-nowrap leading-[1.4] text-accent"
          >
            {phrases[i]}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </>
  );
}

/**
 * Floating evidence window: depth-based pointer parallax (springs) plus a slow
 * vertical bob. Pointer-transparent by default so the Atlas underneath stays
 * interactive; reduced motion and coarse pointers never attach parallax.
 */
function Float({
  children,
  className,
  depth,
  delay,
}: {
  children: ReactNode;
  className: string;
  depth: number;
  delay: number;
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(useTransform(mx, (v) => v * depth), { stiffness: 60, damping: 18 });
  const y = useSpring(useTransform(my, (v) => v * depth), { stiffness: 60, damping: 18 });

  useEffect(() => {
    if (reduce) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const on = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [mx, my, reduce]);

  return (
    <motion.div style={{ x, y }} className={cn("pointer-events-none absolute z-30 hidden", className)}>
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 30, scale: depth < 0 ? 0.82 : 1.14, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
        transition={{ duration: 1.6, delay, ease: EASE_FILM }}
      >
        {/* Bob period grows with depth: far windows drift the slowest. */}
        <div
          className="animate-floaty"
          style={{ animationDelay: `${delay}s`, animationDuration: `${6 + Math.abs(depth) / 10}s` }}
        >
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const reduce = useReducedMotion() ?? false;
  const { entered, playing } = useIntro();
  const sectionRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  const [loadScene, setLoadScene] = useState(false);
  const [hover, setHover] = useState<AtlasHover | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Viewport mode through matchMedia (listens for crossing) — never a stale
  // first-paint window.innerWidth read.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Only mount the canvas while the hero is on screen (saves GPU off-screen).
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Defer the heavy 3D chunk until after first paint of critical text, and
  // until the intro hands the page over (the atlas is never fetched mid-intro).
  useEffect(() => {
    if (!heroVisible || reduce || !entered) return;
    const t = window.setTimeout(() => setLoadScene(true), 800);
    return () => window.clearTimeout(t);
  }, [heroVisible, reduce, entered]);

  // Scroll-linked exit: copy rises and fades, the atlas recedes slightly.
  // All mappings are pinned to static values under reduced motion (the CSS
  // kill-switch cannot stop MotionValue-driven styles).
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -140]);
  const copyFade = useTransform(scrollYProgress, [0, 0.55], [1, reduce ? 1 : 0]);
  const atlasScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.25]);

  const line1 = heroContent.headlineLine1;
  const line2 = heroContent.headlineLine2;

  const onMagneticMove = (e: MouseEvent<HTMLAnchorElement>) => {
    if (reduce) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
  };
  const onMagneticLeave = (e: MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.transform = "translate(0,0)";
  };

  const onSelectNode = (slug: string) => {
    document
      .getElementById(`project-${slug}`)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const showCanvas = heroVisible && loadScene && !reduce;

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-label="Introduction"
      className="relative isolate min-h-[100svh] overflow-hidden"
    >
      {/* Backdrop: near-black base, restrained coral horizon, cool blue-violet core */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-30 bg-[radial-gradient(115%_75%_at_50%_112%,#2a0d14_0%,#150a12_32%,#07070c_64%,#050507_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-30 bg-[radial-gradient(42%_38%_at_50%_42%,rgba(88,140,220,0.14),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-30 bg-[radial-gradient(28%_26%_at_52%_46%,rgba(120,90,220,0.10),transparent_70%)]"
      />
      <div className="absolute inset-0 -z-20">
        <Starfield density={1} paused={playing && !entered} />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-44 bg-gradient-to-b from-transparent to-ink"
      />

      <div className="relative z-20 flex min-h-[100svh] items-center">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-6 pb-20 pt-28 md:pt-32 lg:grid-cols-12 lg:gap-8 2xl:max-w-5xl">
          {/* Copy — renders immediately, never waits for WebGL */}
          <motion.div style={{ y: copyY, opacity: copyFade }} className="lg:col-span-6">
            <motion.a
              href="#contact"
              initial={reduce ? false : { opacity: 0, scale: 0.9, filter: "blur(8px)" }}
              animate={entered ? { opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } } : undefined}
              transition={{ duration: 1, delay: 0.3, ease: EASE_FILM }}
              className="pill mb-7 max-w-full border-white/15 bg-white/[0.03] whitespace-normal backdrop-blur-sm hover:border-white/30 sm:whitespace-nowrap"
            >
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="absolute inset-0 animate-ping rounded-full bg-success" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              {profile.openTo}
            </motion.a>

            <h1 className="font-display text-[clamp(2.5rem,6vw,5rem)] font-bold leading-[1.02] tracking-tight text-paper">
              <span className="block">
                {line1.map((w, i) => (
                  <span key={w}>
                    <Word delay={0.5 + i * 0.06} show={entered} reduce={reduce}>
                      {w}
                    </Word>
                    {i < line1.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>{" "}
              <span className="editorial mt-1 block text-[clamp(2.1rem,5.4vw,4.4rem)] font-normal leading-[1.08]">
                {line2.map((w, i) => (
                  <span key={w}>
                    <Word
                      delay={0.5 + (line1.length + i) * 0.06}
                      show={entered}
                      reduce={reduce}
                      className={w === heroContent.headlineEmphasisWord ? "text-coral" : undefined}
                    >
                      {w}
                    </Word>
                    {i < line2.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>
            </h1>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={entered ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.7, delay: 1.35, ease: EASE_FILM }}
              className="mt-6 flex items-baseline gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted"
            >
              <span>Focus</span>
              <Rotator active={entered} />
            </motion.p>

            <motion.p
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={entered ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.8, delay: 1.5, ease: EASE_FILM }}
              className="mt-5 max-w-xl text-lede text-muted"
            >
              {profile.valueStatement}
            </motion.p>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={entered ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.8, delay: 1.7, ease: EASE_FILM }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                href="#work"
                onMouseMove={onMagneticMove}
                onMouseLeave={onMagneticLeave}
                className="magnetic btn-primary"
              >
                {heroContent.primaryCtaLabel} <ArrowDown size={16} aria-hidden="true" />
              </a>
              <a href={profile.links.resume} download className="btn-secondary">
                {heroContent.resumeCtaLabel}
              </a>
            </motion.div>

            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={entered ? { opacity: 1 } : undefined}
              transition={{ duration: 0.7, delay: 1.95, ease: EASE_FILM }}
              className="mt-8 flex items-center gap-2"
            >
              {[
                { href: profile.links.github, label: "GitHub profile", Icon: Github },
                { href: profile.links.linkedin, label: "LinkedIn profile", Icon: Linkedin },
                { href: `mailto:${profile.email}`, label: `Email ${profile.email}`, Icon: Mail },
              ].map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("mailto") ? undefined : "_blank"}
                  rel={href.startsWith("mailto") ? undefined : "noreferrer"}
                  aria-label={label}
                  className="inline-flex h-9 w-9 items-center justify-center border border-line text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                </a>
              ))}
            </motion.div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
              {heroTools.map((name, i) => (
                <motion.span
                  key={name}
                  className="flex items-center gap-1.5 font-mono text-[11px] text-muted"
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={entered ? { opacity: 1, y: 0 } : undefined}
                  transition={{ duration: 0.7, delay: 2.05 + i * 0.06, ease: EASE_FILM }}
                >
                  <ToolMark name={name} size={13} /> {name}
                </motion.span>
              ))}
            </div>
          </motion.div>

          {/* Atlas — deferred, fenced, with static fallback */}
          <motion.div style={{ scale: atlasScale }} className="origin-center lg:col-span-6">
            <motion.figure
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={entered ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 1.2, delay: 0.45, ease: EASE_FILM }}
            >
              <div
                data-atlas-mode={isMobile ? "simple" : "full"}
                className="relative h-[380px] overflow-hidden border border-line bg-ink-2 md:h-[480px]"
                style={{ touchAction: "pan-y" }}
              >
                {showCanvas ? (
                  <AtlasErrorBoundary fallback={<AtlasFallback />}>
                    <Suspense fallback={<AtlasFallback />}>
                      <AtlasCanvas
                        onHover={setHover}
                        onSelect={onSelectNode}
                        interactive={!isMobile}
                        simple={isMobile}
                      />
                    </Suspense>
                  </AtlasErrorBoundary>
                ) : (
                  <AtlasFallback />
                )}
              </div>
              <figcaption
                aria-live="polite"
                className="mt-3 max-w-full font-mono text-xs text-muted xl:max-w-[22rem] 2xl:max-w-none"
              >
                {hover
                  ? `${hover.label} · ${hover.kind}${hover.slug ? " — click to open the case study" : ""}`
                  : heroContent.atlasCaption}
              </figcaption>
            </motion.figure>
          </motion.div>
        </div>
      </div>

      <motion.a
        href="#proof"
        initial={reduce ? false : { opacity: 0 }}
        animate={entered ? { opacity: 1 } : undefined}
        transition={{ delay: 3, duration: 0.6, ease: EASE_FILM }}
        className="absolute bottom-8 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-[0.3em] text-muted sm:flex"
      >
        scroll
        <span aria-hidden="true" className="relative h-9 w-px overflow-hidden bg-line">
          <span className="absolute inset-x-0 top-0 h-3 animate-[scrollcue_1.8s_ease-in-out_infinite] bg-accent" />
        </span>
      </motion.a>

      {/* Floating evidence windows — xl: pair over the atlas field; 2xl: all four */}
      {entered && (
        <>
          <Float className="left-[1.5%] top-[13%] w-[224px] 2xl:block" depth={-26} delay={2.1}>
            <TestReportWindow />
          </Float>
          <Float className="right-[2%] top-[14%] w-[224px] xl:block" depth={-18} delay={2.3}>
            <RetrievalPipelineWindow />
          </Float>
          <Float className="bottom-[11%] left-[2.5%] w-[232px] 2xl:block" depth={20} delay={2.45}>
            <EvidenceThreadWindow />
          </Float>
          <Float className="bottom-[12%] right-[3%] w-[232px] xl:block" depth={28} delay={2.6}>
            <McpPreviewWindow />
          </Float>
        </>
      )}
    </section>
  );
}
