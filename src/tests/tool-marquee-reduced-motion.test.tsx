/**
 * ToolMarquee under prefers-reduced-motion — isolated in its own file because
 * framer-motion caches the reduced-motion media state per module instance.
 * The band must render statically: no moving tracks, no duplicated content,
 * one readable wrapped list of real technologies.
 */

// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ToolMarquee } from "../components/ToolMarquee.tsx";
import { marqueeTechnologies } from "../lib/marquee.ts";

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

describe("ToolMarquee reduced motion", () => {
  it("renders a static wrapped list instead of moving tracks", () => {
    const { container } = render(<ToolMarquee />);
    expect(container.querySelector("[data-testid='marquee-track']")).toBeNull();
    expect(container.querySelectorAll("[style*='animation']")).toHaveLength(0);

    const list = screen.getByRole("list");
    const items = within(list).getAllByRole("listitem");
    const texts = items.map((li) => li.textContent);
    const pool = marqueeTechnologies();
    expect(texts).toEqual(pool);
    // Nothing announced twice.
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("keeps the heading and the text-only fallback for missing brand marks", () => {
    render(<ToolMarquee />);
    expect(
      screen.getByRole("heading", { name: /tools and technologies i build with/i }),
    ).toBeInTheDocument();
    const restApi = screen.getByText("REST APIs");
    expect(restApi.closest("span")?.querySelector("svg")).toBeNull();
  });
});
