/**
 * Phase 6 sections under prefers-reduced-motion — isolated in its own file
 * because framer-motion caches the reduced-motion media state per module
 * instance. The banner's scroll-linked parallax is JavaScript-driven and NOT
 * covered by the CSS kill-switch, so these checks are the RM gate for the
 * new sections: full content, no transforms, no hidden initial states.
 */

// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { IntroContext } from "../hooks/introContext.ts";
import { Banner } from "../components/Banner.tsx";
import { Experience } from "../components/Experience.tsx";
import { Skills } from "../components/Skills.tsx";
import { Contact } from "../components/Contact.tsx";
import { Footer } from "../components/Footer.tsx";
import { bannerContent, education, profile } from "../data/portfolio.ts";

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

function assertNoMotionStyles(container: HTMLElement, scope = "*") {
  const styled = Array.from(container.querySelectorAll(scope + "[style]"));
  for (const el of styled) {
    const style = el.getAttribute("style") ?? "";
    expect(style, `${el.tagName}.${el.className} must not carry motion styles`)
      .not.toMatch(/transform:|opacity:|scale\(/);
  }
  return styled;
}

describe("Banner under reduced motion", () => {
  it("renders the full band with no scroll-linked parallax styles", () => {
    render(<Banner />);
    const section = screen.getByRole("region", {
      name: "From the systems to the person behind them",
    });
    const styled = assertNoMotionStyles(section);
    // Only the star-shadow spans may carry inline styles.
    for (const el of styled) {
      expect((el.getAttribute("style") ?? "").startsWith("box-shadow:")).toBe(true);
    }
    // Content is immediately visible.
    expect(within(section).getByText(bannerContent.quote)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: bannerContent.ctaLabel })).toBeInTheDocument();
  });
});

describe("Experience/Skills/Contact/Footer under reduced motion", () => {
  it("Experience renders education and credentials statically", () => {
    const { container } = render(<Experience />);
    assertNoMotionStyles(container);
    expect(container.textContent).toContain(education.period);
  });

  it("Skills renders the card grid statically", () => {
    const { container } = render(<Skills />);
    assertNoMotionStyles(container);
    expect(container.textContent).toContain("Toolkit, grouped.");
  });

  it("Contact renders the panel statically", () => {
    const { container } = render(<Contact />);
    assertNoMotionStyles(container);
    expect(container.querySelector(".rounded-\\[32px\\]")).not.toBeNull();
  });

  it("Footer keeps replay functional and remains static", () => {
    const replay = vi.fn();
    const { container } = render(
      <IntroContext.Provider
        value={{
          playing: false,
          entered: true,
          setEntered: () => {},
          finish: () => {},
          replay,
          sound: true,
          setSound: () => {},
          run: 0,
          hasIntro: true,
        }}
      >
        <Footer />
      </IntroContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    expect(replay).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain(profile.watermark[0]);
    expect(container.textContent).toContain(profile.watermark[1]);
  });
});
