import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Briefcase, Check, Copy, Users, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { contactSection, profile } from "../data/portfolio.ts";
import { EASE_ENTRANCE, REVEAL_VIEWPORT } from "../lib/motion.ts";

/*
 * Contact — one cinematic coral bloom panel (F2: opacity/y40/scale .98->1,
 * 1s entrance, fires once) instead of a stack. Inside it: the big verified
 * email row with copy-to-clipboard feedback (success/failure, ~1.6s), two
 * professional-engagement cards (career + technical collaboration, every
 * action a real link), and the recorded channels.
 *
 * Honesty: no response-time promises (removed), no fake forms — anything the
 * visitor can act on is a real link or the native mailto.
 *
 * Reduced motion: the entrance is disabled entirely — the panel renders in
 * its final state; only the copy button keeps its (involuntary, <2s) state
 * feedback.
 */

type CopyState = "idle" | "copied" | "failed";

const FEEDBACK_MS = 1600;

interface ActionLink {
  label: string;
  href: string;
  download?: boolean;
}

function EngagementCards() {
  const cards: {
    key: string;
    icon: LucideIcon;
    kicker: string;
    title: string;
    body: string;
    links: ActionLink[];
  }[] = [
    {
      key: "career",
      icon: Briefcase,
      kicker: "For teams hiring",
      title: "Career opportunities",
      body: contactSection.careerBody,
      links: [
        { label: "Email about a role", href: `mailto:${profile.email}` },
        { label: `Call ${profile.phone}`, href: profile.phoneHref },
        { label: "Reach on LinkedIn", href: profile.links.linkedin },
        { label: "Resume (PDF)", href: profile.links.resume, download: true },
      ],
    },
    {
      key: "collaboration",
      icon: Users,
      kicker: "For engineers & recruiters",
      title: "Code & API preview",
      body: contactSection.collaborationBody,
      links: [
        { label: "View GitHub", href: profile.links.github },
        { label: "Try the MCP playground", href: "/mcp" },
        { label: "Browse the work", href: "#work" },
      ],
    },
  ];

  return (
    <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article key={card.key} className="card card-interactive h-full p-6 md:p-8">
            <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted">
              <Icon size={13} aria-hidden="true" className="text-coral" />
              {card.kicker}
            </p>
            <h3 className="mt-3 font-display text-xl font-bold text-paper">{card.title}</h3>
            <p className="mt-2 text-base leading-relaxed text-muted">{card.body}</p>
            <ul className="mt-5 flex flex-wrap gap-2.5">
              {card.links.map((link) => {
                const external = /^https?:/.test(link.href) && !link.download;
                return (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      download={link.download ? true : undefined}
                      className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-paper transition-colors hover:text-accent"
                    >
                      {link.label} <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </article>
        );
      })}
    </div>
  );
}

export function Contact() {
  const reduce = useReducedMotion() ?? false;
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const feedbackTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
  }, []);

  const flash = (state: CopyState) => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    setCopyState(state);
    feedbackTimer.current = window.setTimeout(() => setCopyState("idle"), FEEDBACK_MS);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      flash("copied");
    } catch {
      // Clipboard unavailable (permissions/policy) — say so; the mailto still works.
      flash("failed");
    }
  };

  const content = (
    <>
      <p className="eyebrow">{contactSection.eyebrow}</p>
      <h2 className="title mt-3 max-w-3xl md:text-5xl">
        {contactSection.title}{" "}
        <span className="editorial text-coral">{contactSection.emphasis}</span>
      </h2>
      <p className="mt-6 inline-flex max-w-full items-center gap-3 border border-line bg-ink-2 px-4 py-2 font-mono text-xs uppercase tracking-[0.16em] text-paper">
        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
        <span className="truncate">{profile.openTo}</span>
      </p>

      <div className="mt-10 flex max-w-full flex-wrap items-center gap-4">
        <a
          href={`mailto:${profile.email}`}
          className="inline-block max-w-full break-all font-display text-2xl font-bold text-paper underline decoration-coral decoration-2 underline-offset-8 transition-colors hover:text-coral md:text-4xl"
        >
          {profile.email}
        </a>
        <button
          type="button"
          onClick={copyEmail}
          aria-label={
            copyState === "copied"
              ? "Email copied"
              : copyState === "failed"
                ? "Could not copy email"
                : "Copy email address"
          }
          className="inline-flex items-center gap-2 border border-line bg-ink-2 px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:border-accent hover:text-accent"
        >
          {copyState === "copied" && <Check size={14} aria-hidden="true" />}
          {copyState === "idle" && <Copy size={14} aria-hidden="true" />}
          {copyState === "failed" && <Copy size={14} aria-hidden="true" className="text-coral" />}
          <span aria-live="polite">
            {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy"}
          </span>
        </button>
      </div>

      <EngagementCards />

      <p className="mt-8 font-mono text-xs tracking-[0.08em] text-muted">
        Based in {profile.location} · {profile.role} ·{" "}
        <a href={profile.phoneHref} className="text-paper transition-colors hover:text-accent">
          {profile.phone}
        </a>
      </p>
    </>
  );

  const panel = reduce ? (
    <div className="relative overflow-hidden rounded-[32px] border border-coral/25 bg-ink p-7 sm:p-10 md:p-14">
      {content}
    </div>
  ) : (
    <motion.div
      className="relative overflow-hidden rounded-[32px] border border-coral/25 bg-ink p-7 sm:p-10 md:p-14"
      initial={{ opacity: 0, y: 40, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: 1, ease: EASE_ENTRANCE }}
    >
      {content}
    </motion.div>
  );

  return (
    <section id="contact" aria-label="Contact" className="relative z-10 border-t border-line bg-ink-2">
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div aria-hidden="true" className="pointer-events-none absolute left-0 right-0 top-[16%] z-0 h-72 bg-[radial-gradient(46%_100%_at_38%_50%,rgba(255,92,92,0.10),transparent_70%)]" />
        <div className="relative z-10">{panel}</div>
      </div>
    </section>
  );
}
