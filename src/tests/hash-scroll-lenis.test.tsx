/**
 * Hash navigation + managed smooth scrolling (Phase 4). Verifies the shared
 * responsibility split: useHashScroll prefers the managed scroller when one
 * is running and falls back to native scrolling everywhere else, while the
 * /mcp route never initializes one.
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeAll, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const lenisMock = vi.hoisted(() => ({
  instances: [] as Array<{
    raf: ReturnType<typeof vi.fn>;
    scrollTo: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }>,
}));

vi.mock("lenis", () => {
  class LenisMock {
    raf = vi.fn();
    scrollTo = vi.fn();
    destroy = vi.fn();
    constructor() {
      lenisMock.instances.push(this);
    }
  }
  return { default: LenisMock };
});

import { useSmoothScroll } from "../hooks/useSmoothScroll.ts";
import { useHashScroll } from "../hooks/useHashScroll.ts";
import { MCPPage } from "../pages/MCPPage.tsx";

beforeAll(() => {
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
  window.scrollTo = vi.fn();
});

beforeEach(() => {
  lenisMock.instances.length = 0;
});

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

function HomeHarness() {
  useSmoothScroll();
  useHashScroll();
  return <div id="work">work section</div>;
}

function HashOnly() {
  useHashScroll();
  return <div id="work">work section</div>;
}

describe("hash navigation integration", () => {
  it("routes hash navigation through the managed scroller on the homepage", async () => {
    const scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;

    const { unmount } = render(
      <MemoryRouter initialEntries={["/#work"]}>
        <HomeHarness />
      </MemoryRouter>,
    );
    await nextFrame();

    expect(lenisMock.instances).toHaveLength(1);
    expect(lenisMock.instances[0].scrollTo).toHaveBeenCalledWith(document.getElementById("work"), {
      offset: -88,
      immediate: false,
    });
    expect(scrollIntoView).not.toHaveBeenCalled();

    unmount();
    expect(lenisMock.instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it("falls back to native scrolling when no managed instance is running", async () => {
    const scrollIntoView = vi.fn();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;

    render(
      <MemoryRouter initialEntries={["/#work"]}>
        <HashOnly />
      </MemoryRouter>,
    );
    await nextFrame();

    expect(lenisMock.instances).toHaveLength(0);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
  });

  it("scrolling back to top (no hash) stays native", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <HomeHarness />
      </MemoryRouter>,
    );
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });

  it("does not initialize smooth scrolling on the /mcp route", () => {
    render(
      <MemoryRouter initialEntries={["/mcp"]}>
        <MCPPage />
      </MemoryRouter>,
    );
    expect(lenisMock.instances).toHaveLength(0);
  });
});
