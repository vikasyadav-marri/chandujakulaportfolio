/**
 * Statement (Phase 4) — animated path under normal motion: approved copy,
 * word-for-word order, every word in the DOM from the start, and readable
 * contrast even before illumination. The scroll-through feel itself is a
 * manual browser check.
 */

// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Statement } from "../components/Statement.tsx";
import { profile, statementContent } from "../data/portfolio.ts";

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

describe("Statement", () => {
  it("renders the approved statement word-for-word in reading order", () => {
    render(<Statement />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent!.trim().replace(/\s+/g, " ")).toBe(profile.valueStatement);
  });

  it("keeps every word in the DOM from the start, dimmed but readable", () => {
    render(<Statement />);
    const heading = screen.getByRole("heading", { level: 2 });
    const words = profile.valueStatement.split(" ");
    const spans = Array.from(heading.querySelectorAll<HTMLElement>("span"));
    expect(spans).toHaveLength(words.length);
    words.forEach((word, i) => expect(spans[i].textContent).toBe(word));

    const opacities = spans.map((s) => (s.style.opacity === "" ? 1 : Number(s.style.opacity)));
    for (const opacity of opacities) expect(opacity).toBeGreaterThanOrEqual(0.3);
    // The scroll drive is wired — words start below full contrast.
    expect(opacities.some((o) => o < 1)).toBe(true);
  });

  it("reserves serif emphasis for the editorial words only", () => {
    render(<Statement />);
    const editorial = Array.from(
      document.querySelectorAll("h2 .editorial"),
      (el) => el.textContent,
    );
    expect(editorial).toEqual([...statementContent.emphasisWords]);
  });
});
