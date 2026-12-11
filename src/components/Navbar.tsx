import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Menu, X } from "lucide-react";
import { navLinks, mcpNavLink, profile } from "../data/portfolio.ts";
import { useActiveSection } from "../hooks/useActiveSection.ts";
import { useIntro } from "../hooks/introContext.ts";
import { cn } from "../lib/cn.ts";
import { EASE_FILM } from "../lib/motion.ts";
import { pauseSmoothScroll } from "../lib/smoothScroll.ts";

/** Section ids the nav can highlight, in document order (module-stable). */
const NAV_SECTION_IDS = navLinks.map((l) => l.href.slice(1));

/** Crossing this scroll threshold swaps the pill to its solid treatment. */
const SCROLLED_AT_PX = 24;

/**
 * Floating glass-pill nav (Phase 4). Enters with the intro handover, grows
 * more solid past ~24px of scroll (passive listener, state only flips when
 * the threshold is crossed), marks the section crossing the reading band via
 * IntersectionObserver, and keeps a keyboard-accessible mobile menu.
 */
export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { entered } = useIntro();
  const { pathname } = useLocation();
  const active = useActiveSection(NAV_SECTION_IDS);
  const onHome = pathname === "/";
  // From /mcp, section links must land on the homepage first, then scroll.
  const sectionTo = (hash: string) => (onHome ? hash : `/${hash}`);

  useEffect(() => {
    const update = () =>
      setScrolled((prev) => {
        const next = window.scrollY > SCROLLED_AT_PX;
        return prev === next ? prev : next;
      });
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    // Keep the managed smooth scroller from scrolling the page behind the
    // open menu (no-op when no instance is running).
    pauseSmoothScroll(open);
    return () => {
      document.body.style.overflow = "";
      pauseSmoothScroll(false);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <motion.header
      initial={{ y: -28, opacity: 0, filter: "blur(10px)" }}
      animate={
        entered
          ? { y: 0, opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }
          : { y: -28, opacity: 0, filter: "blur(10px)" }
      }
      transition={{ duration: 1.1, delay: 0.15, ease: EASE_FILM }}
      className="fixed inset-x-0 top-3 z-50 px-3 sm:top-5"
    >
      <nav
        aria-label="Primary"
        data-scrolled={scrolled}
        className={cn(
          "mx-auto flex h-14 max-w-[1020px] items-center justify-between gap-3 rounded-full border pl-5 pr-3 backdrop-blur-md",
          "transition-[background-color,border-color,box-shadow] duration-500",
          scrolled
            ? "border-paper/15 bg-ink/80 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl"
            : "border-paper/10 bg-ink/45",
        )}
      >
        <Link to="/" aria-label={`${profile.name} — home`} className="flex shrink-0 items-center gap-2.5">
          <span aria-hidden="true" className="font-mono text-sm font-medium tracking-widest text-paper">
            {profile.initials}<span className="text-accent">.</span>
          </span>
          <span
            aria-hidden="true"
            className="hidden font-display text-sm font-semibold tracking-tight text-paper xl:inline"
          >
            {profile.name}
          </span>
        </Link>

        <ul className="hidden items-center gap-5 lg:flex xl:gap-7">
          {navLinks.map((l) => {
            const isActive = onHome && active === l.href.slice(1);
            return (
              <li key={l.href}>
                <Link
                  to={sectionTo(l.href)}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "font-mono text-xs uppercase tracking-[0.18em] transition-colors",
                    isActive ? "text-accent" : "text-muted hover:text-accent",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              to={mcpNavLink.href}
              aria-current={pathname === "/mcp" ? "page" : undefined}
              className="font-mono text-xs uppercase tracking-[0.18em] text-accent transition-opacity hover:opacity-70"
              aria-label="MCP Playground"
            >
              {mcpNavLink.label}
            </Link>
          </li>
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={profile.links.resume}
            download
            className="magnetic hidden items-center gap-2 rounded-full border border-line px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-paper transition-colors hover:border-accent hover:text-accent sm:inline-flex"
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            Resume
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-paper transition-colors hover:border-accent hover:text-accent lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.25, ease: EASE_FILM }}
            className="mx-auto mt-2 max-w-[1020px] rounded-2xl border border-paper/10 bg-ink/95 p-3 backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navLinks.map((l) => {
                const isActive = onHome && active === l.href.slice(1);
                return (
                  <li key={l.href}>
                    <Link
                      to={sectionTo(l.href)}
                      onClick={() => setOpen(false)}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "block rounded-xl px-4 py-3 font-mono text-sm uppercase tracking-[0.18em] transition-colors",
                        isActive ? "text-accent" : "text-paper hover:bg-paper/5 hover:text-accent",
                      )}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to={mcpNavLink.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === "/mcp" ? "page" : undefined}
                  className="block rounded-xl px-4 py-3 font-mono text-sm uppercase tracking-[0.18em] text-accent hover:bg-paper/5"
                  aria-label="MCP Playground"
                >
                  {mcpNavLink.label}
                </Link>
              </li>
              <li>
                <a
                  href={profile.links.resume}
                  download
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-3 font-mono text-sm uppercase tracking-[0.18em] text-accent hover:bg-paper/5"
                >
                  <Download size={16} aria-hidden="true" /> Resume
                </a>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
