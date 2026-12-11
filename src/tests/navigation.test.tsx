/**
 * Navigation tests — the portfolio has a homepage and an /mcp route.
 * Verifies cross-route navigation, hash scrolling and mobile-menu behaviour.
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { Navbar } from "../components/Navbar.tsx";
import { profile } from "../data/portfolio.ts";
import { useHashScroll } from "../hooks/useHashScroll.ts";

beforeAll(() => {
  // jsdom does not implement these — stub them.
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  window.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}{location.hash}</div>;
}

function renderAt(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <LocationProbe />
      <Navbar />
      <Routes>
        <Route path="/" element={<div>HOME</div>} />
        <Route path="/mcp" element={<div>MCP</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Navbar navigation", () => {
  it("logo links to the homepage from /mcp", () => {
    renderAt("/mcp");
    const logo = screen.getByRole("link", { name: `${profile.name} — home` });
    expect(logo).toHaveAttribute("href", "/");
  });

  it("section links point to homepage anchors when on /mcp", () => {
    renderAt("/mcp");
    const projectsLinks = screen.getAllByRole("link", { name: "Projects" });
    expect(projectsLinks.length).toBeGreaterThan(0);
    for (const link of projectsLinks) {
      expect(link).toHaveAttribute("href", "/#work");
    }
    const engLinks = screen.getAllByRole("link", { name: "Engineering" });
    for (const link of engLinks) {
      expect(link).toHaveAttribute("href", "/#engineering");
    }
    const expLinks = screen.getAllByRole("link", { name: "Education" });
    for (const link of expLinks) {
      expect(link).toHaveAttribute("href", "/#experience");
    }
  });

  it("section links are plain hash anchors on the homepage", () => {
    renderAt("/");
    const projectsLinks = screen.getAllByRole("link", { name: "Projects" });
    expect(projectsLinks.length).toBeGreaterThan(0);
    for (const link of projectsLinks) {
      // react-router v7 renders the resolved href ("/#work" or "#work")
      expect(link.getAttribute("href")).toMatch(/^\/#work$|#work$/);
    }
  });

  it("navigating to a section link from /mcp lands on /#work", () => {
    renderAt("/mcp");
    const projectsLinks = screen.getAllByRole("link", { name: "Projects" });
    fireEvent.click(projectsLinks[0]);
    expect(screen.getByTestId("location").textContent).toBe("/#work");
  });

  it("MCP link is marked current on /mcp and not on /", () => {
    const { unmount } = renderAt("/mcp");
    const mcpLinks = screen.getAllByRole("link", { name: "MCP Playground" });
    expect(mcpLinks.length).toBeGreaterThan(0);
    for (const link of mcpLinks) {
      expect(link).toHaveAttribute("aria-current", "page");
    }
    unmount();
    renderAt("/");
    const homeMcpLinks = screen.getAllByRole("link", { name: "MCP Playground" });
    for (const link of homeMcpLinks) {
      expect(link).not.toHaveAttribute("aria-current");
    }
  });

  it("mobile menu closes after selecting a destination", () => {
    renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: /open menu/i }));
    expect(screen.getByRole("button", { name: /close menu/i })).toBeInTheDocument();
    const menu = document.getElementById("mobile-menu");
    if (!menu) throw new Error("mobile menu not found");
    const projectsLinks = within(menu).getAllByRole("link", { name: "Projects" });
    fireEvent.click(projectsLinks[0]);
    expect(screen.queryByRole("button", { name: /close menu/i })).not.toBeInTheDocument();
  });
});

describe("Navbar scrolled state, active section and mobile menu (Phase 4)", () => {
  it("swaps to the solid pill treatment past the scroll threshold and back", () => {
    renderAt("/");
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav).toHaveAttribute("data-scrolled", "false");

    Object.defineProperty(window, "scrollY", { writable: true, configurable: true, value: 120 });
    fireEvent.scroll(window);
    expect(nav).toHaveAttribute("data-scrolled", "true");

    Object.defineProperty(window, "scrollY", { writable: true, configurable: true, value: 0 });
    fireEvent.scroll(window);
    expect(nav).toHaveAttribute("data-scrolled", "false");
  });

  it("marks the section crossing the reading band with aria-current=location", () => {
    const OriginalIO = globalThis.IntersectionObserver;
    let callback: IntersectionObserverCallback | null = null;
    const observed: string[] = [];

    class CapturingIO {
      root = null;
      rootMargin = "";
      thresholds: number[] = [];
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe(el: Element) {
        observed.push(el.id);
      }
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    globalThis.IntersectionObserver = CapturingIO as unknown as typeof IntersectionObserver;

    const hero = document.createElement("section");
    hero.id = "hero";
    const work = document.createElement("section");
    work.id = "work";
    document.body.append(hero, work);

    renderAt("/");
    expect(observed).toContain("work");
    expect(callback).not.toBeNull();

    act(() => {
      (callback as unknown as (entries: IntersectionObserverEntry[]) => void)([
        { isIntersecting: true, target: work } as unknown as IntersectionObserverEntry,
      ]);
    });

    const current = screen
      .getAllByRole("link", { name: "Projects" })
      .filter((l) => l.getAttribute("aria-current") === "location");
    expect(current).toHaveLength(1);
    for (const link of screen.getAllByRole("link", { name: "Home" })) {
      expect(link).not.toHaveAttribute("aria-current");
    }

    hero.remove();
    work.remove();
    globalThis.IntersectionObserver = OriginalIO;
  });

  it("exposes the same destinations in the mobile menu and closes it on Escape", () => {
    renderAt("/");
    fireEvent.click(screen.getByRole("button", { name: /open menu/i }));
    const menu = document.getElementById("mobile-menu");
    if (!menu) throw new Error("mobile menu not found");
    for (const label of ["Home", "Projects", "Engineering", "Education", "About", "Contact"]) {
      expect(within(menu).getByRole("link", { name: label })).toBeInTheDocument();
    }
    expect(within(menu).getByRole("link", { name: "MCP Playground" })).toBeInTheDocument();
    expect(within(menu).getByRole("link", { name: /resume/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: /open menu/i })).toBeInTheDocument();
  });
});

describe("useHashScroll", () => {
  function Harness() {
    useHashScroll();
    return (
      <div>
        <div id="work">work section</div>
        <LocationProbe />
      </div>
    );
  }

  it("scrolls to the hash target on a URL with a hash", async () => {
    render(
      <MemoryRouter initialEntries={["/#work"]}>
        <Harness />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("location").textContent).toBe("/#work");
    // useHashScroll scrolls inside requestAnimationFrame — wait a frame.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("scrolls to top when there is no hash", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Harness />
      </MemoryRouter>,
    );
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });
});
