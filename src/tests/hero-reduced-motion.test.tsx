/**
 * Hero under prefers-reduced-motion: the final composition is rendered
 * immediately — no blur/translate waits, no rotation interval, no fade-in.
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Hero } from "../components/Hero.tsx";
import { heroContent, heroWindowsContent, profile } from "../data/portfolio.ts";

beforeAll(() => {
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
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Hero (reduced motion)", () => {
  it("renders every element in its final visible state, no delays", () => {
    const { container } = render(
      <MemoryRouter>
        <Hero />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(profile.headline);

    for (const el of container.querySelectorAll<HTMLElement>("h1 span, p, figure")) {
      expect(el.style.opacity).not.toBe("0");
      expect(el.style.filter).not.toContain("blur");
    }

    // The rotator is static: the first phrase only, no animation interval.
    expect(screen.getByText(heroContent.rotatorPhrases[0])).toBeInTheDocument();
    expect(screen.queryByText(heroContent.rotatorPhrases[1])).toBeNull();

    // The evidence windows are present immediately.
    expect(screen.getByText(heroWindowsContent.apiSummary.title)).toBeInTheDocument();
    expect(screen.getByText(`mcp · ${profile.mcpServerName}`)).toBeInTheDocument();
  });
});
