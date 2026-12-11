/**
 * Statement under prefers-reduced-motion — isolated in its own file because
 * framer-motion caches the reduced-motion media state per module instance.
 * The statement must be fully visible immediately, with no scroll-linked
 * JS-driven styles left behind.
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

describe("Statement reduced motion", () => {
  it("shows the full statement immediately with no scroll-linked styles", () => {
    render(<Statement />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.textContent!.trim().replace(/\s+/g, " ")).toBe(profile.valueStatement);
    expect(heading.getAttribute("style")).toBeNull();
    for (const span of heading.querySelectorAll("span")) {
      expect((span as HTMLElement).getAttribute("style")).toBeNull();
    }
  });

  it("keeps the editorial serif emphasis", () => {
    render(<Statement />);
    const editorial = Array.from(
      document.querySelectorAll("h2 .editorial"),
      (el) => el.textContent,
    );
    expect(editorial).toEqual([...statementContent.emphasisWords]);
  });
});
