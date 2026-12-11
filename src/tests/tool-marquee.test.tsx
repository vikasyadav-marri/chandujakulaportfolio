/**
 * ToolMarquee (Phase 4) — content provenance, animated structure and
 * screen-reader behaviour under normal motion. The visual feel of the two
 * counter-scrolling rows is a manual browser check.
 */

// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ToolMarquee } from "../components/ToolMarquee.tsx";
import { MARQUEE_TIMING, marqueeTechnologies } from "../lib/marquee.ts";
import {
  experience,
  featuredProjects,
  moreProjects,
  skillGroups,
} from "../data/portfolio.ts";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

describe("ToolMarquee content", () => {
  it("only lists technologies the portfolio actually claims, deduped", () => {
    const claimed = new Set([
      ...Object.values(skillGroups).flat(),
      ...featuredProjects.flatMap((p) => p.tech),
      ...moreProjects.flatMap((p) => p.tech),
      ...experience.flatMap((e) => e.tech),
    ]);
    const pool = marqueeTechnologies();
    expect(pool.length).toBeGreaterThan(10);
    expect(new Set(pool).size).toBe(pool.length);
    for (const name of pool) {
      expect(claimed.has(name), `"${name}" is not in the portfolio data`).toBe(true);
    }
  });

  it("introduces the band with a real heading", () => {
    render(<ToolMarquee />);
    expect(
      screen.getByRole("heading", { name: /tools and technologies i build with/i }),
    ).toBeInTheDocument();
  });
});

describe("ToolMarquee animated structure", () => {
  it("renders two counter-scrolling CSS-driven tracks with duplicated halves", () => {
    const { container } = render(<ToolMarquee />);
    const tracks = container.querySelectorAll<HTMLElement>("[data-testid='marquee-track']");
    expect(tracks).toHaveLength(2);
    expect(tracks[0]).toHaveAttribute("data-direction", "left");
    expect(tracks[1]).toHaveAttribute("data-direction", "right");

    // Timings are centralized in MARQUEE_TIMING.
    expect(tracks[0].getAttribute("style")).toContain(`${MARQUEE_TIMING.rowOneSeconds}s`);
    expect(tracks[1].getAttribute("style")).toContain(`${MARQUEE_TIMING.rowTwoSeconds}s`);

    // The duplicated half exists only for the seamless loop; each track is
    // exactly two copies.
    for (const track of tracks) {
      expect(track.children.length).toBeGreaterThan(0);
      expect(track.children.length % 2).toBe(0);
      const half = track.children.length / 2;
      for (let i = 0; i < half; i++) {
        expect(track.children[i].textContent).toBe(track.children[i + half].textContent);
      }
    }
  });

  it("hides the moving tracks from assistive tech and announces the list once", () => {
    const { container } = render(<ToolMarquee />);
    const tracks = container.querySelectorAll("[data-testid='marquee-track']");
    for (const track of tracks) {
      expect(track.closest("[aria-hidden='true']")).not.toBeNull();
    }

    const lists = screen.getAllByRole("list");
    expect(lists).toHaveLength(1);
    const items = Array.from(lists[0].children, (li) => li.textContent);
    const pool = marqueeTechnologies();
    expect(items).toEqual(pool);
  });

  it("degrades missing brand marks to text-only chips without breaking others", () => {
    const { container } = render(<ToolMarquee />);
    const chips = Array.from(container.querySelectorAll("[data-testid='marquee-track'] > span"));
    const restApi = chips.find((c) => c.textContent === "REST APIs");
    expect(restApi).toBeTruthy();
    expect(restApi!.querySelector("svg")).toBeNull();

    const java = chips.find((c) => c.textContent === "Java");
    expect(java).toBeTruthy();
    expect(java!.querySelector("svg")).not.toBeNull();
  });

  it("contains no focusable or interactive elements (no keyboard traps)", () => {
    const { container } = render(<ToolMarquee />);
    expect(container.querySelectorAll("a, button, input, select, textarea, [tabindex]")).toHaveLength(
      0,
    );
  });
});
