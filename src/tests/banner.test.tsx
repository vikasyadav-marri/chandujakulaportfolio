/**
 * Banner — the cinematic landscape band. Composition assertions here cover
 * the static layers: deterministic star field (no canvas, no loop), three
 * SVG ridges, decorative layers hidden from AT, and copy drawn from the
 * approved portfolio data. Every query is scoped to this test's container
 * because cleanup is manual in this suite (globals: false).
 */

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Banner } from "../components/Banner.tsx";
import { starShadows } from "../lib/bannerStars.ts";
import { bannerContent, profile } from "../data/portfolio.ts";

afterEach(cleanup);

function renderBanner() {
  const { container } = render(<Banner />);
  const band = container.querySelector("section") as HTMLElement;
  return { container, band };
}

describe("Banner composition", () => {
  it("renders the band with its accessible name and rounded frame", () => {
    const { container, band } = renderBanner();
    expect(band.getAttribute("aria-label")).toBe(
      "From the systems to the person behind them",
    );
    expect(container.querySelector("canvas")).toBeNull();
    // The rounded frame class is part of the assembled composition.
    expect(band.firstElementChild?.className).toContain("rounded-[28px]");
  });

  it("paints the deterministic box-shadow starfield without canvas", () => {
    const { band } = renderBanner();
    // jsdom's CSS parser silently drops box-shadow declarations, so the
    // DOM-level check covers the layers and the pure helper covers content.
    const starSpans = Array.from(band.querySelectorAll<HTMLElement>("span")).filter(
      (el) => el.className.includes("h-[1px]"),
    );
    expect(starSpans).toHaveLength(2);
    for (const star of starSpans) {
      expect(star.getAttribute("aria-hidden")).toBe("true");
      expect(star.className).toContain("block");
      expect(star.className).toContain("absolute");
    }
    // Deterministic stars: same shadow list on repeated calls, px lengths and
    // paper-colored alphas only.
    const far = starShadows([
      { x: 120.4, y: 64.9, a: 0.5, spread: false },
      { x: 640, y: 210, a: 0.9, spread: true },
    ]);
    expect(far).toBe(
      "120px 65px 0 0 rgba(244,242,237,0.50), 640px 210px 0 1px rgba(244,242,237,0.90)",
    );
    expect(starShadows([{ x: 5, y: 5, a: 0.2, spread: false }])).toContain("rgba(244,242,237,0.20)");
    expect(starShadows([{ x: -3, y: 900, a: 1, spread: false }])).toBe(
      "-3px 900px 0 0 rgba(244,242,237,1.00)",
    );
  });

  it("draws three ridge SVGs stretched to the full width", () => {
    const { band } = renderBanner();
    // The three composition ridges declare preserveAspectRatio; the literals
    // used in the copy block do not.
    const ridges = Array.from(band.querySelectorAll("svg")).filter(
      (svg) => svg.getAttribute("preserveAspectRatio") === "none",
    );
    expect(ridges).toHaveLength(3);
  });

  it("renders the approved editorial statement and availability line", () => {
    const { band } = renderBanner();
    const statement = Array.from(band.querySelectorAll("p")).find((p) =>
      (p.textContent ?? "").includes(bannerContent.quote),
    )!;
    expect(statement).toBeDefined();
    expect(statement.textContent?.trim().startsWith("“")).toBe(false);

    const availability = Array.from(band.querySelectorAll("p")).find((p) =>
      (p.textContent ?? "").includes(profile.openTo),
    )!;
    expect(availability.textContent).toBe(`${profile.openTo} · ${profile.location}`);
  });
});

describe("Banner copy link", () => {
  it("links to the education/credentials section that follows", () => {
    const { band } = renderBanner();
    const link = Array.from(band.querySelectorAll("a")).find((a) =>
      (a.textContent ?? "").includes(bannerContent.ctaLabel),
    )!;
    expect(link).toBeDefined();
    expect(link.getAttribute("href")).toBe(bannerContent.ctaHref);
  });
});
