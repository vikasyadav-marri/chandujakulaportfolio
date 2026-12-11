import { useEffect, useRef } from "react";
import { cn } from "../lib/cn.ts";

/* Starfield — depth-layered 2D canvas backdrop.
   Stars are spread across depth layers (size, brightness, speed and parallax
   all scale with z). The loop is event-driven: it starts only when the canvas
   is on screen, the tab is visible and the caller has not paused it, and it
   fully stops otherwise (no background rAF burn). Reduced motion renders a
   single static composition instead of an animation loop.

   Decorative only: the canvas is aria-hidden and pointer-transparent, so it
   never intercepts hero interaction. */

type Star = { x: number; y: number; z: number; r: number; tw: number; sp: number; hue: number };
type Shoot = { x: number; y: number; vx: number; vy: number; life: number };

interface StarfieldProps {
  /** Multiplies the viewport-area star count (1 = blueprint density). */
  density?: number;
  /** Freeze drawing entirely (e.g. while the cinematic intro owns the screen). */
  paused?: boolean;
  className?: string;
}

export function Starfield({ density = 1, paused = false, className }: StarfieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // Lets the [paused] effect poke the loop without re-creating it.
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return; // jsdom / no-canvas environments: render nothing, draw nothing

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let stars: Star[] = [];
    const shoots: Shoot[] = [];
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const build = () => {
      // Re-measured on every resize (never a stale first-paint viewport read).
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.floor(((w * h) / 2600) * density * (mobile ? 0.7 : 1));
      stars = Array.from({ length: n }, () => {
        const z = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          z,
          r: z * 1.25 + 0.2,
          tw: Math.random() * Math.PI * 2,
          sp: 0.6 + Math.random() * 2.2,
          // Mostly white, some warm (coral/amber bias) and some cool (blue).
          hue: Math.random() < 0.12 ? 18 + Math.random() * 25 : Math.random() < 0.25 ? 205 : -1,
        };
      });
    };

    const render = (time: number, animate: boolean) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const px = s.x + mouse.x * s.z * 18;
        const py = s.y + mouse.y * s.z * 12 - (animate ? (time * 2 * s.z) % h : 0);
        const yy = ((py % h) + h) % h;
        const a = animate
          ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(s.tw + time * s.sp)) * (0.35 + s.z * 0.65)
          : 0.3 + s.z * 0.5;
        ctx.beginPath();
        ctx.fillStyle = s.hue < 0 ? `rgba(255,255,255,${a})` : `hsla(${s.hue},95%,72%,${a})`;
        ctx.arc(px, yy, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.25) {
          ctx.beginPath();
          ctx.fillStyle = s.hue < 0 ? `rgba(255,255,255,${a * 0.12})` : `hsla(${s.hue},95%,65%,${a * 0.18})`;
          ctx.arc(px, yy, s.r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!animate) return;
      if (Math.random() < 0.006 && shoots.length < 2) {
        shoots.push({
          x: Math.random() * w * 0.8,
          y: Math.random() * h * 0.35,
          vx: 7 + Math.random() * 4,
          vy: 2.5 + Math.random() * 2,
          life: 1,
        });
      }
      for (let i = shoots.length - 1; i >= 0; i--) {
        const s = shoots[i];
        const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
        g.addColorStop(0, `rgba(255,255,255,${s.life})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 14, s.y - s.vy * 14);
        ctx.stroke();
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.018;
        if (s.life <= 0) shoots.splice(i, 1);
      }
    };

    const frame = (t: number) => {
      if (!running) return;
      if (!visible || pausedRef.current || document.hidden) {
        stop();
        return;
      }
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;
      render(t / 1000, true);
      raf = requestAnimationFrame(frame);
    };

    const shouldRun = () => visible && !pausedRef.current && !document.hidden;
    const start = () => {
      if (running || reduce || !shouldRun()) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const sync = () => (shouldRun() ? start() : stop());
    syncRef.current = sync;

    const rebuild = () => {
      build();
      if (reduce) render(0, false);
    };

    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    build();
    if (reduce) {
      // Reduced motion: one coherent static frame, no listeners, no loop.
      render(0, false);
    } else {
      if (!coarse) window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("resize", rebuild);
      document.addEventListener("visibilitychange", sync);
      sync();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      sync();
    });
    io.observe(canvas);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(rebuild);
      ro.observe(canvas);
    }

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      syncRef.current = () => {};
      io.disconnect();
      ro?.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", rebuild);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [density]);

  // Pausing/resuming without rebuilding the star field (no visual jump).
  useEffect(() => {
    syncRef.current();
  }, [paused]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    />
  );
}
