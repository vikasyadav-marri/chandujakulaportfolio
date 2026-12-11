import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { Reveal } from "./Reveal.tsx";

interface SectionHeadProps {
  /** Small mono label above the title. */
  eyebrow?: string;
  /** Section title — copy is always supplied by the caller. */
  title: ReactNode;
  /** Optional serif-italic emphasized phrase appended to the title. */
  emphasis?: string;
  /** Optional supporting paragraph under the title. */
  description?: string;
  /** Optional right-aligned link or auxiliary action. */
  aside?: ReactNode;
  /** Semantic heading level — keep the document outline honest. */
  headingLevel?: "h2" | "h3";
  className?: string;
}

/**
 * Shared section-heading rhythm: eyebrow, display title (with optional serif
 * emphasis), supporting paragraph, and a right-aligned aside on wide screens.
 * Stacks vertically on small screens. No copy lives inside this component.
 */
export function SectionHead({
  eyebrow,
  title,
  emphasis,
  description,
  aside,
  headingLevel: Heading = "h2",
  className,
}: SectionHeadProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <Reveal className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <Heading className="title">
          {title}
          {emphasis && (
            <>
              {" "}
              <span className="editorial">{emphasis}</span>
            </>
          )}
        </Heading>
        {description && <p className="lede mt-4">{description}</p>}
      </Reveal>
      {aside && (
        <Reveal delay={0.1} className="shrink-0">
          {aside}
        </Reveal>
      )}
    </div>
  );
}
