import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { audioUnlocked, startSoundtrack, stopSoundtrack } from "../../lib/cinematic-audio.ts";
import { pauseSmoothScroll } from "../../lib/smoothScroll.ts";
import { EASE_FILM } from "../../lib/motion.ts";
import { useIntro } from "../../hooks/introContext.ts";
import { heroContent, profile } from "../../data/portfolio.ts";
import { INTRO_CUE, UniverseEngine, type IntroCue } from "./universe.ts";

const NAME = profile.name.toUpperCase();
const ROLE = profile.role.toUpperCase();
/** Concise cinematic strapline derived from portfolio data. */
const STRAPLINE = heroContent.introStrapline;

// Events that count as a user activation for autoplay.
const GESTURES = ["pointerdown", "pointerup", "click", "keydown"] as const;

/**
 * The opening sequence: ~9 s, once per browser session, homepage only. Visuals
 * run on the canvas storyboard engine (./universe); typography and atmosphere
 * are layered on top; the score is synthesized (lib/cinematic-audio). Sound
 * starts immediately when the browser allows it, otherwise on the visitor's
 * first click, tap or key press, in sync with the timeline. Skipping never
 * starts or unlocks the soundtrack.
 */
export function CinematicIntro() {
  const { playing, setEntered, finish, run, sound, setSound } = useIntro();
  if (!playing) return null;
  return (
    <Sequence key={run} setEntered={setEntered} finish={finish} sound={sound} setSound={setSound} />
  );
}

type SequenceProps = {
  setEntered: (value: boolean) => void;
  finish: () => void;
  sound: boolean;
  setSound: (value: boolean) => void;
};

function Sequence({ setEntered, finish, sound, setSound }: SequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<UniverseEngine | null>(null);
  const [cues, setCues] = useState<Set<IntroCue>>(() => new Set());
  const [mobile] = useState(() => window.innerWidth < 768);
  const scoreStarted = useRef(false);
  const scoreBlocked = useRef(false);
  const soundRef = useRef(sound);
  const has = (cue: IntroCue) => cues.has(cue);

  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const onCue = useCallback(
    (cue: IntroCue) => {
      setCues((prev) => new Set(prev).add(cue));
      if (cue === "emerge") setEntered(true);
      if (cue === "done") finish();
    },
    [setEntered, finish],
  );

  // Engine lifecycle: one rAF loop, full cleanup.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    document.documentElement.style.overflow = "hidden";
    // Freeze the managed smooth scroller too — it can still scroll the page
    // programmatically even while the CSS overflow lock is in place.
    pauseSmoothScroll(true);
    const engine = new UniverseEngine(canvas, { mobile, onCue });
    engineRef.current = engine;
    engine.start();
    const onResize = () => engine.resize();
    const onPointerMove = (event: PointerEvent) =>
      engine.setPointer(
        event.clientX / window.innerWidth - 0.5,
        event.clientY / window.innerHeight - 0.5,
      );
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      engine.stop();
      engineRef.current = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.style.overflow = "";
      pauseSmoothScroll(false);
    };
  }, [mobile, onCue]);

  // Hand the page back as the overlay starts leaving.
  useEffect(() => {
    if (cues.has("exit")) {
      document.documentElement.style.overflow = "";
      pauseSmoothScroll(false);
    }
  }, [cues]);

  // Soundtrack: start as soon as the browser permits, otherwise on the first
  // gesture that is not the skip or sound controls.
  const tryStartSound = useCallback(() => {
    if (scoreStarted.current || scoreBlocked.current || !soundRef.current) return;
    const t = engineRef.current?.t ?? 0;
    if (t > INTRO_CUE.exit) return;
    scoreStarted.current = true;
    startSoundtrack(t, mobile ? 0.75 : 1);
  }, [mobile]);

  useEffect(() => {
    let cancelled = false;
    void audioUnlocked().then((allowed) => {
      if (!cancelled && allowed) tryStartSound();
    });
    const onGesture = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("[data-intro-skip], [data-intro-sound]")) return;
      tryStartSound();
    };
    for (const type of GESTURES) window.addEventListener(type, onGesture, { passive: true });
    return () => {
      cancelled = true;
      for (const type of GESTURES) window.removeEventListener(type, onGesture);
    };
  }, [tryStartSound]);

  // Stop the score whenever the sequence unmounts (done, skip or navigation).
  useEffect(
    () => () => {
      if (scoreStarted.current) stopSoundtrack(1.1);
    },
    [],
  );

  const skip = useCallback(() => {
    scoreBlocked.current = true; // skipping means "get me in": no sound starts after this
    if (scoreStarted.current) stopSoundtrack(0.6);
    document.documentElement.style.overflow = "";
    engineRef.current?.jump(INTRO_CUE.emerge);
  }, []);

  const toggleSound = () => {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    if (!next) {
      if (scoreStarted.current) stopSoundtrack(0.4);
      scoreStarted.current = false;
    } else if (!scoreBlocked.current) {
      tryStartSound();
    }
  };

  const exiting = has("exit");

  return (
    <motion.div
      className="intro-overlay fixed inset-0 z-[55] overflow-hidden bg-[#04050a]"
      role="dialog"
      aria-label={`Intro: ${profile.name}, ${profile.role}`}
      animate={exiting ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 1.7, ease: EASE_FILM }}
      style={{ pointerEvents: exiting ? "none" : "auto" }}
    >
      {/* Atmosphere: cool central glow, faint volumetric shafts, warm undertone */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 2.6, delay: 0.9 }}
        style={{
          background:
            "radial-gradient(38% 34% at 50% 50%, rgba(96,110,214,0.15), rgba(42,44,104,0.06) 45%, transparent 72%)",
        }}
      />
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: has("name") ? 1 : 0.6 }}
        transition={{ duration: 2.4, delay: 1.6 }}
        style={{
          background: "radial-gradient(70% 45% at 50% 108%, rgba(233,162,59,0.08), transparent 70%)",
        }}
      />
      <motion.div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 3, delay: 2 }}
        aria-hidden="true"
      >
        {[-18, 4, 22].map((offset, i) => (
          <div
            key={offset}
            className="intro-shaft absolute top-[-30%] h-[160%] w-[22vw]"
            style={{
              left: `${30 + offset}%`,
              transform: `rotate(${14 + i * 4}deg)`,
              animationDelay: `${i * -4}s`,
              background:
                "linear-gradient(90deg, transparent, rgba(190,200,255,0.022) 30%, rgba(200,210,255,0.05) 50%, rgba(190,200,255,0.022) 70%, transparent)",
            }}
          />
        ))}
      </motion.div>

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* Backlight blooming behind the name */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[90vw] -translate-x-1/2 -translate-y-1/2"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={has("name") ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 }}
        transition={{ duration: 2.4, ease: EASE_FILM }}
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(closest-side, rgba(255,238,220,0.07), rgba(233,162,59,0.045) 55%, transparent 80%)",
        }}
      />

      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{ background: "radial-gradient(85% 75% at 50% 50%, transparent 55%, rgba(0,0,0,0.75) 100%)" }}
      />

      {/* Title block — decorative: the page beneath carries the real content */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center"
        aria-hidden="true"
      >
        <p
          className="relative select-none font-serif text-[#f6f2ec]"
          style={{
            fontSize: mobile ? "clamp(2.5rem, 13.5vw, 4.2rem)" : "clamp(3rem, 9.4vw, 9.2rem)",
            lineHeight: 1,
            letterSpacing: "0.04em",
          }}
        >
          <span className="relative inline-block whitespace-nowrap">
            {NAME.split("").map((char, i) => {
              const mid = (NAME.length - 1) / 2;
              return (
                <motion.span
                  key={i}
                  className="inline-block will-change-transform"
                  initial={{
                    opacity: 0,
                    x: `${(i - mid) * 0.13}em`,
                    y: "0.12em",
                    filter: `blur(${mobile ? 6 : 12}px)`,
                    scale: 1.05,
                  }}
                  animate={
                    has("name")
                      ? {
                          opacity: 1,
                          x: "0em",
                          y: "0em",
                          filter: "blur(0px)",
                          scale: 1,
                          transitionEnd: { filter: "none" },
                        }
                      : undefined
                  }
                  transition={{ duration: 1.7, delay: Math.abs(i - mid) * 0.05, ease: EASE_FILM }}
                  style={{ textShadow: "0 0 42px rgba(255,255,255,0.08)" }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              );
            })}
            {/* Cinematic light pass: a highlight clipped to the letters, travelling once. */}
            <motion.span
              className="pointer-events-none absolute inset-0 whitespace-nowrap"
              initial={{ backgroundPosition: "130% 0", opacity: 0 }}
              animate={has("sweep") ? { backgroundPosition: "-40% 0", opacity: [0, 1, 1, 0] } : undefined}
              transition={{ duration: 1.6, ease: [0.45, 0, 0.2, 1] }}
              style={{
                backgroundImage:
                  "linear-gradient(100deg, transparent 38%, rgba(255,246,226,0) 42%, rgba(255,246,226,0.95) 50%, rgba(255,220,170,0) 58%, transparent 62%)",
                backgroundSize: "260% 100%",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {NAME}
            </motion.span>
          </span>
        </p>

        <motion.div
          className="mt-6 flex items-center gap-4 sm:mt-8 sm:gap-6"
          initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
          animate={
            has("title")
              ? { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }
              : undefined
          }
          transition={{ duration: 1.2, ease: EASE_FILM }}
        >
          <motion.span
            className="h-px w-10 origin-right bg-gradient-to-l from-accent/80 to-transparent sm:w-20"
            initial={{ scaleX: 0 }}
            animate={has("title") ? { scaleX: 1 } : undefined}
            transition={{ duration: 1.4, delay: 0.2, ease: EASE_FILM }}
          />
          <span className="font-mono text-[12px] font-medium uppercase tracking-[0.38em] text-white/85 sm:text-[15px] sm:tracking-[0.46em]">
            {ROLE}
          </span>
          <motion.span
            className="h-px w-10 origin-left bg-gradient-to-r from-accent/80 to-transparent sm:w-20"
            initial={{ scaleX: 0 }}
            animate={has("title") ? { scaleX: 1 } : undefined}
            transition={{ duration: 1.4, delay: 0.2, ease: EASE_FILM }}
          />
        </motion.div>
        <motion.p
          className="mt-4 font-mono text-[10px] uppercase tracking-[0.42em] text-white/40 sm:text-[11px]"
          initial={{ opacity: 0, y: 8 }}
          animate={has("title") ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 1.1, delay: 0.45, ease: EASE_FILM }}
        >
          {STRAPLINE}
        </motion.p>
      </div>

      {/* Film letterbox */}
      <motion.div
        className="absolute inset-x-0 top-0 h-[7vh] bg-black"
        initial={{ y: 0 }}
        animate={exiting ? { y: "-100%" } : { y: 0 }}
        transition={{ duration: 1.4, ease: EASE_FILM }}
        aria-hidden="true"
      />
      <motion.div
        className="absolute inset-x-0 bottom-0 h-[7vh] bg-black"
        initial={{ y: 0 }}
        animate={exiting ? { y: "100%" } : { y: 0 }}
        transition={{ duration: 1.4, ease: EASE_FILM }}
        aria-hidden="true"
      />

      {/* Progress hairline */}
      <motion.div
        className="absolute bottom-[7vh] left-0 h-px w-full origin-left bg-gradient-to-r from-transparent via-accent/70 to-accent/0"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: INTRO_CUE.exit, ease: "linear" }}
        aria-hidden="true"
      />

      {/* Controls */}
      <AnimatePresence>
        {!exiting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="absolute inset-x-0 bottom-[7vh] flex items-center justify-between px-5 pb-4 sm:px-8"
          >
            <button
              type="button"
              data-intro-sound
              onClick={toggleSound}
              aria-pressed={!sound}
              aria-label={sound ? "Mute intro soundtrack" : "Unmute intro soundtrack"}
              className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-white/45 transition-colors hover:text-white/85"
            >
              {sound ? (
                <Volume2 size={12} aria-hidden="true" />
              ) : (
                <VolumeX size={12} aria-hidden="true" />
              )}
              {sound ? "Sound on" : "Muted"}
            </button>
            <button
              type="button"
              data-intro-skip
              onClick={skip}
              className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/45 transition-colors hover:text-white/85"
            >
              Skip intro →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
