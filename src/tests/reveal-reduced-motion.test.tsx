/**
 * Reduced-motion behaviour — isolated in its own file because framer-motion
 * caches the prefers-reduced-motion media state per module instance at first
 * render. Here matchMedia reports reduced motion from the very start, so the
 * whole file exercises the reduced-motion path.
 */

// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import DesignSystemPreview from "../dev/DesignSystemPreview.tsx";
import { CinematicIntro } from "../components/intro/CinematicIntro.tsx";
import { IntroProvider } from "../hooks/useIntro.tsx";
import { INTRO_SEEN_CLASS } from "../hooks/introContext.ts";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

describe("Reduced motion", () => {
  it("Reveal renders content immediately in its final visible state", () => {
    const { container } = render(<Reveal>visible immediately</Reveal>);
    expect(screen.getByText("visible immediately")).toBeInTheDocument();
    const el = container.firstElementChild as HTMLElement;
    // No inline animation styles at all — nothing waits for an animation.
    expect(el.getAttribute("style")).toBeNull();
    expect(el.tagName).toBe("DIV");
  });

  it("Reveal keeps className and children intact without motion", () => {
    const { container } = render(
      <Reveal delay={0.3} className="static-class">
        <span>child</span>
      </Reveal>,
    );
    const el = container.firstElementChild as HTMLElement;
    expect(el.className).toBe("static-class");
    expect(el.style.opacity).toBe("");
  });

  it("SectionHead renders its heading immediately", () => {
    render(<SectionHead eyebrow="Eyebrow" title="Immediate" description="desc" />);
    const heading = screen.getByRole("heading", { level: 2, name: "Immediate" });
    expect(heading).toBeInTheDocument();
    expect(heading.closest("[style]")).toBeNull();
  });

  it("the dev preview renders with motion disabled", () => {
    render(<DesignSystemPreview />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("skips the cinematic intro entirely and never locks the page", () => {
    sessionStorage.clear();
    render(
      <IntroProvider>
        <CinematicIntro />
      </IntroProvider>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    expect(document.documentElement.classList.contains(INTRO_SEEN_CLASS)).toBe(true);
  });
});
