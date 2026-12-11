import type { CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { MARQUEE_ROWS, MARQUEE_TIMING, marqueeTechnologies } from "../lib/marquee.ts";
import { ToolChip } from "./ToolChip.tsx";

const EDGE_FADE = "linear-gradient(to right, transparent, black 8%, black 92%, transparent)";

/**
 * Technology band between the hero and the statement (Phase 4). Two rows
 * glide in opposite directions using one CSS keyframe animation each — the
 * duplicated halves exist only for a seamless loop and are aria-hidden; the
 * same technologies are announced once through a static list. Pauses on hover
 * or keyboard focus inside the band. Under reduced motion it renders as a
 * static wrapped list of the same chips instead of moving tracks.
 */
export function ToolMarquee() {
  const reduce = useReducedMotion() ?? false;

  return (
    <section
      aria-labelledby="stack-heading"
      className="marquee-band relative overflow-hidden py-14 sm:py-16"
    >
      <h2
        id="stack-heading"
        className="text-center font-mono text-[11px] uppercase tracking-[0.22em] text-muted"
      >
        Tools and technologies I build with
      </h2>

      {reduce ? (
        <ul className="mx-auto mt-8 flex max-w-5xl flex-wrap items-center justify-center gap-2.5 px-6">
          {marqueeTechnologies().map((name) => (
            <li key={name}>
              <ToolChip name={name} size="sm" />
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div className="mt-8 space-y-3" aria-hidden="true">
            {MARQUEE_ROWS.map((row, r) => (
              <div
                key={r}
                className="relative overflow-hidden"
                style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
              >
                <div
                  data-testid="marquee-track"
                  data-direction={r === 0 ? "left" : "right"}
                  className="marquee-track flex w-max items-center"
                  style={
                    {
                      "--marquee-duration": `${
                        r === 0 ? MARQUEE_TIMING.rowOneSeconds : MARQUEE_TIMING.rowTwoSeconds
                      }s`,
                    } as CSSProperties
                  }
                >
                  {[...row, ...row].map((name, i) => (
                    <ToolChip key={`${name}-${i}`} name={name} size="sm" className="mr-3" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* The one accessible statement of the band's contents. */}
          <ul className="sr-only">
            {marqueeTechnologies().map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
