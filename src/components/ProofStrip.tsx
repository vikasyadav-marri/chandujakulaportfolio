import { proofMetrics } from "../data/portfolio.ts";
import { CountUp } from "./CountUp.tsx";
import { Reveal } from "./Reveal.tsx";

/** Proof strip — 4 real numbers only, each counts up once. */
export function ProofStrip() {
  return (
    <section id="proof" aria-label="Proof in numbers" className="relative z-10 border-y border-line bg-ink-2">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {proofMetrics.map((m, i) => (
            <Reveal key={m.label} delay={i * 0.08}>
              <div className="border-l-2 border-accent pl-4">
                <dd className="font-display text-4xl font-bold tracking-tight text-paper md:text-5xl">
                  <CountUp end={m.end} display={m.display} />
                </dd>
                <dt className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-paper">
                  {m.label}
                </dt>
                <p className="mt-1 text-sm text-muted">{m.source}</p>
              </div>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
