/**
 * Managed Lenis lifecycle for the homepage (Phase 4).
 *
 * One instance, one rAF loop, owned by a single caller — in practice
 * src/hooks/useSmoothScroll.ts, mounted only by the homepage App. The /mcp
 * route never initializes it, and reduced motion never initializes it, so
 * both keep fully native scrolling. If Lenis fails to construct, every
 * helper here degrades to native behavior.
 */
import Lenis from "lenis";

let instance: Lenis | null = null;
let rafId: number | null = null;
/** Desired state while an overlay locks the page (intro, menus, drawers). */
let paused = false;

/** Mirrors the html scroll-padding-top so Lenis stops clear of the nav pill. */
const SCROLL_TOP_OFFSET_PX = 88;

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/** True while a managed Lenis instance is running. */
export function isSmoothScrollActive(): boolean {
  return instance !== null;
}

/**
 * Stops/resumes the managed instance while an overlay locks the page (intro
 * sequence, mobile menu, case-study drawer) so wheel input cannot scroll the
 * page behind the overlay. The lock is remembered even if it is requested
 * before the instance exists (child effects run before the owning effect),
 * and it is a no-op on routes without an instance (/mcp, reduced motion).
 */
export function pauseSmoothScroll(next: boolean) {
  paused = next;
  if (!instance) return;
  if (next) instance.stop();
  else instance.start();
}

/**
 * Starts the managed instance and its single rAF loop. Returns a cleanup that
 * stops the loop and destroys the instance. Calling it while already active is
 * a no-op, so there are never two instances or two loops; cleanup is
 * idempotent and safe to call twice.
 */
export function initSmoothScroll(): () => void {
  if (instance) return () => {};

  let next: Lenis;
  try {
    next = new Lenis({ duration: 1.15, smoothWheel: true });
  } catch {
    return () => {};
  }
  instance = next;
  if (paused) next.stop();

  const tick = (time: number) => {
    next.raf(time);
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    stopLoop();
    if (instance === next) instance = null;
    next.destroy();
  };
}

/**
 * Scrolls to an element through Lenis with the same curve as wheel scrolling.
 * Returns false when no instance is running, so callers can fall back to
 * native scrolling instead of being forced through a broken path.
 */
export function smoothScrollTo(
  target: HTMLElement,
  options: { immediate?: boolean } = {},
): boolean {
  if (!instance) return false;
  instance.scrollTo(target, { offset: -SCROLL_TOP_OFFSET_PX, immediate: options.immediate ?? false });
  return true;
}

/**
 * Document-level click handling for plain same-page hash anchors (hero CTAs,
 * scroll cue, footer). Deliberately conservative:
 *
 * - pointer activation only (`detail > 0`): keyboard activation of an anchor
 *   keeps native, immediate behavior — keyboard users are never forced into
 *   smooth scrolling (the skip link is a plain anchor);
 * - left button, no modifier keys, no `download`, no `target`;
 * - only literal `#fragment` links whose target exists on the page — external,
 *   mailto, router links (react-router prevents default first) and buttons are
 *   never touched;
 * - does nothing at all unless a managed instance is running.
 *
 * The URL is updated with pushState so back/forward history keeps working
 * without a full navigation or a native jump.
 */
export function attachSmoothAnchorHandler(): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.detail === 0) return;
    const target = event.target as Element | null;
    const anchor = target?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
    if (!anchor) return;
    if (anchor.hasAttribute("download")) return;
    if (anchor.target && anchor.target !== "_self") return;
    const href = anchor.getAttribute("href");
    if (!href || href.length < 2) return;
    const el = document.getElementById(href.slice(1));
    if (!el) return;
    if (!smoothScrollTo(el)) return;
    event.preventDefault();
    window.history.pushState(null, "", href);
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
