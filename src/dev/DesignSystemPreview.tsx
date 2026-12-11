/**
 * Development-only design-system preview (/design-system).
 *
 * Not part of the production bundle — registered behind import.meta.env.DEV.
 * It renders the Phase 1 primitives with real tokens and honest labels; it
 * neither replaces nor alters the homepage or the /mcp route.
 */

import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import { GlassWindow } from "../components/GlassWindow.tsx";
import { ToolChip } from "../components/ToolChip.tsx";
import { skillGroups, proofMetrics } from "../data/portfolio.ts";

const COLORS: { name: string; token: string; note: string }[] = [
  { name: "ink", token: "--color-ink", note: "page background" },
  { name: "ink-2", token: "--color-ink-2", note: "default surface" },
  { name: "ink-3", token: "--color-ink-3", note: "elevated surface" },
  { name: "paper", token: "--color-paper", note: "primary text" },
  { name: "muted", token: "--color-muted", note: "secondary text" },
  { name: "line", token: "--color-line", note: "hairlines" },
  { name: "line-strong", token: "--color-line-strong", note: "active borders" },
  { name: "accent", token: "--color-accent", note: "amber identity" },
  { name: "coral", token: "--color-coral", note: "cinematic accent" },
  { name: "tech", token: "--color-tech", note: "diagrams / signals" },
  { name: "success", token: "--color-success", note: "state" },
  { name: "warn", token: "--color-warn", note: "state" },
  { name: "danger", token: "--color-danger", note: "state" },
  { name: "focus", token: "--color-focus", note: "focus ring" },
];

const SHOWCASE_TOOLS = [
  "Java",
  "Spring Boot",
  "Spring Data JPA (Hibernate)",
  "MySQL",
  "JDBC",
  "Git",
  "GitHub",
  "Maven",
  "Postman",
  "IntelliJ IDEA",
  "REST APIs",
  "DTO Pattern",
];

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignSystemPreview() {
  return (
    <main className="mx-auto max-w-6xl space-y-20 px-6 py-16">
      <header className="space-y-4">
        <p className="pill" data-tone="coral">
          dev only · /design-system
        </p>
        <h1 className="display">
          Design system <span className="editorial">foundation</span>
        </h1>
        <p className="lede max-w-2xl">
          Phase 1 primitives for the hybrid cinematic system: tokens, typography,
          motion, surfaces. This route exists only in development builds.
        </p>
        <nav className="flex gap-4 font-mono text-xs uppercase tracking-[0.14em]">
          <a className="text-accent hover:underline" href="/">
            ← Homepage
          </a>
          <a className="text-accent hover:underline" href="/mcp">
            MCP playground →
          </a>
        </nav>
      </header>

      <Panel title="Color tokens">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {COLORS.map((c) => (
            <div key={c.token} className="card p-3">
              <div
                className="mb-3 h-14 rounded-sm border border-line"
                style={{ background: `var(${c.token})` }}
              />
              <p className="font-mono text-xs text-paper">{c.name}</p>
              <p className="font-mono text-[0.65rem] text-muted">{c.token}</p>
              <p className="mt-1 text-[0.65rem] text-muted">{c.note}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Typography">
        <div className="space-y-6">
          <p className="display">Display — inspect, evaluate, trust.</p>
          <p className="title">
            Section title with <span className="editorial">editorial emphasis</span>
          </p>
          <p className="lede max-w-2xl">
            Lede paragraph — responsive clamp scale, muted, comfortable measure.
          </p>
          <p className="eyebrow">Eyebrow / system label</p>
          <p className="meta">meta · JetBrains Mono · 12px · muted</p>
          <p className="font-serif text-2xl italic text-paper">
            Instrument Serif italic — editorial statements only.
          </p>
        </div>
      </Panel>

      <Panel title="Motion tokens (src/lib/motion.ts)">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="card p-4">
            <p className="font-mono text-xs text-accent">EASE_FILM</p>
            <p className="mt-2 font-mono text-xs text-muted">[0.16, 1, 0.3, 1] — intro, stage, windows</p>
          </div>
          <div className="card p-4">
            <p className="font-mono text-xs text-accent">EASE_ENTRANCE</p>
            <p className="mt-2 font-mono text-xs text-muted">
              [0.22, 1, 0.36, 1] — reveals, cards, stagger
            </p>
          </div>
        </div>
        <p className="meta">
          One shared language: 0.9s reveals · 28px rise · 8px blur settle (filter removed on
          completion) · 0.35s/0.25s UI transitions.
        </p>
      </Panel>

      <Panel title="Reveal primitive">
        <div className="grid gap-4 md:grid-cols-2">
          <Reveal className="card p-6">
            <h3 className="title text-xl">Standard reveal</h3>
            <p className="mt-2 text-sm text-muted">
              Opacity + 28px rise + blur(8px) settle, 0.9s, entrance easing, fires once at
              −80px viewport margin.
            </p>
          </Reveal>
          <div className="card border-dashed p-6">
            <h3 className="title text-xl">Reduced motion</h3>
            <p className="mt-2 text-sm text-muted">
              With <span className="font-mono text-xs">prefers-reduced-motion: reduce</span>,
              Reveal renders content immediately in its final state — no transform, no blur, no
              waiting. Emulate it in DevTools → Rendering → Emulate CSS media feature.
            </p>
          </div>
        </div>
        <Reveal delay={0.15} className="card mt-4 p-6">
          <p className="meta">
            delayed reveal · delay=0.15 — used for staggered siblings
          </p>
        </Reveal>
      </Panel>

      <Panel title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="btn-primary">
            Primary
          </button>
          <button type="button" className="btn-secondary">
            Secondary
          </button>
          <button type="button" className="btn-ghost">
            Ghost
          </button>
          <button type="button" className="btn-primary" disabled>
            Disabled
          </button>
          <button type="button" className="btn-secondary" disabled>
            Disabled
          </button>
        </div>
      </Panel>

      <Panel title="Cards">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card p-6">
            <h3 className="font-display font-medium text-paper">Static card</h3>
            <p className="mt-2 text-sm text-muted">
              Hairline border, vertical gradient, top-edge highlight, deep controlled shadow.
            </p>
          </div>
          <a href="#hero" className="card card-interactive block p-6">
            <h3 className="font-display font-medium text-paper">Interactive card</h3>
            <p className="mt-2 text-sm text-muted">
              2px hover elevation, border brightening, 0.3s — keyboard focus uses the global
              focus ring.
            </p>
          </a>
        </div>
      </Panel>

      <Panel title="Pills and status">
        <div className="flex flex-wrap gap-3">
          <span className="pill">neutral chip</span>
          <span className="pill" data-tone="accent">
            accent
          </span>
          <span className="pill" data-tone="coral">
            coral
          </span>
          <span className="pill" data-tone="tech">
            tech
          </span>
          <span className="pill" data-tone="success">
            success
          </span>
          <span className="pill" data-tone="warn">
            warn
          </span>
          <span className="pill" data-tone="danger">
            danger
          </span>
        </div>
        <p className="meta">
          Honesty rule: success/warn/danger tones only for real state. No green “Live” pill
          unless the feature is genuinely live — use the neutral tone for decorative labels.
        </p>
      </Panel>

      <Panel title="Glass windows">
        <div className="grid gap-5 md:grid-cols-2">
          <GlassWindow controls title="Panel with chrome" subtitle="optional subtitle · mono">
            <p className="text-sm text-muted">
              Dark translucent surface, hairline border, top-edge highlight, optional
              window-control dots and header area.
            </p>
          </GlassWindow>
          <GlassWindow
            title="Status comes from the caller"
            status="decorative example"
            headerAside={
              <a href="#tools" className="font-mono text-xs text-accent hover:underline">
                link →
              </a>
            }
          >
            <p className="text-sm text-muted">
              This shell never claims liveness by itself. Any simulated panel must be labelled
              “illustrative”; real panels (e.g. MCP request data) pass their own honest status.
            </p>
          </GlassWindow>
        </div>
        <GlassWindow className="mt-5" controls title="Dot-grid content">
          <div className="dot-grid rounded-md border border-line p-6">
            <p className="font-mono text-xs text-muted">
              .dot-grid — technical diagram backdrop for later phases.
            </p>
          </div>
        </GlassWindow>
      </Panel>

      <Panel title="Technology chips (real data only)">
        <div className="flex flex-wrap gap-2" id="tools">
          {SHOWCASE_TOOLS.map((tool) => (
            <ToolChip key={tool} name={tool} />
          ))}
        </div>
        <p className="meta">
          Icons resolve from simple-icons; REST APIs and DTO Pattern have no brand mark and fall
          back to clean text chips. Chips are decorative labels — they never replace the
          accessible text.
        </p>
      </Panel>

      <Panel title="Section headings">
        <SectionHead
          eyebrow="Eyebrow"
          title="Balanced heading"
          emphasis="with editorial emphasis"
          description="Optional supporting paragraph on the left; the aside slots in on the right at md+ and stacks cleanly on mobile."
          aside={
            <a href="#hero" className="btn-secondary">
              Aside action
            </a>
          }
        />
      </Panel>

      <Panel title="Real-data reference (honesty check)">
        <div className="grid gap-4 md:grid-cols-4">
          {proofMetrics.map((m) => (
            <GlassWindow key={m.label} title={m.display} subtitle={m.label}>
              <p className="meta">{m.source}</p>
            </GlassWindow>
          ))}
        </div>
        <p className="meta">
          Panels above use only figures already verified in src/data/portfolio.ts — groundwork
          for the Phase 6/7 real-data panels. Skill groups available:{" "}
          {Object.keys(skillGroups).join(" · ")}.
        </p>
      </Panel>
    </main>
  );
}
