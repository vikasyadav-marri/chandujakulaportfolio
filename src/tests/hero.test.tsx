/**
 * Hero — composition: entrance is driven by the intro's `entered` state
 * (windows only exist after handover), every floating window carries real
 * portfolio data, the rotator is statically announced once, and the viewport
 * mode follows matchMedia instead of a stale first-paint read.
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Hero } from "../components/Hero.tsx";
import { IntroContext } from "../hooks/introContext.ts";
import { heroWindowsContent, profile } from "../data/portfolio.ts";

type MQLState = { matches: boolean; listeners: Set<() => void> };
const queries = new Map<string, MQLState>();

function mqlFor(query: string): MQLState {
  let state = queries.get(query);
  if (!state) {
    state = { matches: false, listeners: new Set() };
    queries.set(query, state);
  }
  return state;
}

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => {
      const state = mqlFor(query);
      return {
        get matches() {
          return state.matches;
        },
        media: query,
        onchange: null,
        addListener: (cb: () => void) => state.listeners.add(cb),
        removeListener: (cb: () => void) => state.listeners.delete(cb),
        addEventListener: (_type: string, cb: () => void) => state.listeners.add(cb),
        removeEventListener: (_type: string, cb: () => void) => state.listeners.delete(cb),
        dispatchEvent: () => false,
      };
    },
  });
});

beforeEach(() => {
  queries.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

async function renderHero() {
  const result = render(
    <MemoryRouter>
      <Hero />
    </MemoryRouter>,
  );
  await act(async () => {});
  return result;
}

describe("Hero", () => {
  it("renders the headline, focus rotator, CTAs and scroll cue after handover", async () => {
    await renderHero();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(profile.headline);
    expect(screen.getByText(/focus areas:/i)).toBeInTheDocument();
    expect(screen.getByText("Focus")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /explore projects/i })).toHaveAttribute("href", "#work");
    expect(screen.getByRole("link", { name: /download resume/i })).toHaveAttribute(
      "href",
      "/resume.pdf",
    );
    expect(screen.getByRole("link", { name: /scroll/i })).toHaveAttribute("href", "#proof");
  });

  it("shows all four evidence windows with real portfolio data", async () => {
    await renderHero();
    expect(screen.getByText(heroWindowsContent.apiSummary.title)).toBeInTheDocument();
    expect(screen.getByText("10+ endpoints")).toBeInTheDocument();
    expect(screen.getByText(heroWindowsContent.layeredFlow.title)).toBeInTheDocument();
    expect(screen.getByText("Controller + Validation")).toBeInTheDocument();
    expect(screen.getByText(heroWindowsContent.bankingFlow.title)).toBeInTheDocument();
    for (const item of heroWindowsContent.bankingFlow.items) {
      expect(screen.getByText(item)).toBeInTheDocument();
    }
    expect(screen.getByText(`mcp · ${profile.mcpServerName}`)).toBeInTheDocument();
    for (const tool of [
      "get_profile",
      "get_experience",
      "list_projects",
      "get_project_details",
      "get_skills",
      "get_certifications",
    ]) {
      expect(screen.getByText(tool)).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: /open the playground/i })).toHaveAttribute("href", "/mcp");
  });

  it("keeps the windows unmounted until the intro hands the page over", async () => {
    render(
      <MemoryRouter>
        <IntroContext.Provider
          value={{
            playing: true,
            entered: false,
            setEntered: () => {},
            finish: () => {},
            replay: () => {},
            sound: true,
            setSound: () => {},
            run: 0,
            hasIntro: true,
          }}
        >
          <Hero />
        </IntroContext.Provider>
      </MemoryRouter>,
    );
    await act(async () => {});
    expect(screen.queryByText(heroWindowsContent.apiSummary.title)).toBeNull();
    expect(screen.queryByText(`mcp · ${profile.mcpServerName}`)).toBeNull();
  });

  it("tracks the mobile breakpoint through matchMedia, not a stale first read", async () => {
    mqlFor("(max-width: 767px)").matches = true;
    await renderHero();
    const wrapper = document.querySelector("[data-atlas-mode]");
    expect(wrapper).toHaveAttribute("data-atlas-mode", "simple");

    const mobile = mqlFor("(max-width: 767px)");
    mobile.matches = false;
    act(() => {
      mobile.listeners.forEach((listener) => listener());
    });
    expect(wrapper).toHaveAttribute("data-atlas-mode", "full");
  });

  it("lists real technologies in the tool strip", async () => {
    await renderHero();
    for (const tool of ["Java", "Spring Boot", "MySQL", "JDBC", "Maven", "Postman"]) {
      expect(screen.getAllByText(tool).length).toBeGreaterThanOrEqual(1);
    }
  });
});
