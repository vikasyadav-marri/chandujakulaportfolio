/**
 * Footer — cinematic close. The three-zone grid renders data-driven links,
 * the replay action goes through the single intro replay mechanism (a spy on
 * IntroContext, not a reimplementation), and the decorative watermark is
 * aria-hidden with no interactive elements inside it.
 */

// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { IntroContext } from "../hooks/introContext.ts";
import { navLinks, profile } from "../data/portfolio.ts";
import { Footer } from "../components/Footer.tsx";

function renderFooter(replay = vi.fn(), hasIntro = true) {
  return render(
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
        hasIntro,
      }}
    >
      <Footer />
    </IntroContext.Provider>,
  );
}

describe("Footer grid", () => {
  it("renders brand block with the recorded role and location", () => {
    renderFooter();
    expect(screen.getByText(profile.name)).toBeInTheDocument();
    expect(
      screen.getByText(`${profile.role} · ${profile.location}`),
    ).toBeInTheDocument();
  });

  it("exposes the real channels with correct destinations", () => {
    renderFooter();
    expect(screen.getByRole("link", { name: /GitHub$/i })).toHaveAttribute(
      "href",
      profile.links.github,
    );
    expect(screen.getByRole("link", { name: /LinkedIn$/i })).toHaveAttribute(
      "href",
      profile.links.linkedin,
    );
    const resume = screen.getByRole("link", { name: /Resume \(PDF\)$/i });
    expect(resume).toHaveAttribute("download");
    expect(screen.getByRole("link", { name: profile.email })).toHaveAttribute(
      "href",
      `mailto:${profile.email}`,
    );
  });

  it("renders the footer navigation from data, plus the MCP page", () => {
    renderFooter();
    const nav = screen.getByRole("navigation", { name: "Footer" });
    for (const link of navLinks) {
      const anchor = Array.from(nav.querySelectorAll("a")).find(
        (a) => a.textContent?.includes(link.label),
      );
      expect(anchor?.getAttribute("href"), `href for ${link.label}`).toBe(link.href);
    }
    const mcp = screen.getByRole("link", { name: /MCP Playground/ });
    expect(mcp).toHaveAttribute("href", "/mcp");
    expect(mcp).not.toHaveAttribute("target");
  });
});

describe("Replay and watermark", () => {
  it("offers replay only when the intro mechanism exists, wired to that mechanism", () => {
    const replay = vi.fn();
    const { rerender } = renderFooter(replay, true);
    fireEvent.click(screen.getByRole("button", { name: "Replay intro" }));
    expect(replay).toHaveBeenCalledTimes(1);
    rerender(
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
          hasIntro: false,
        }}
      >
        <Footer />
      </IntroContext.Provider>,
    );
    expect(screen.queryByRole("button", { name: "Replay intro" })).toBeNull();
  });

  it("keeps back-to-top as a real hash link", () => {
    renderFooter();
    expect(screen.getByRole("link", { name: /Back to top/ })).toHaveAttribute("href", "#hero");
  });

  it("marks the name watermark decorative and non-interactive", () => {
    const { container } = renderFooter();
    const watermark = container.querySelector('div[aria-hidden="true"]');
    expect(watermark).not.toBeNull();
    expect(watermark?.textContent).toContain(profile.watermark[0]);
    expect(watermark?.textContent).toContain(profile.watermark[1]);
    // No links or buttons inside the decorative layer.
    expect(watermark?.querySelector("a, button")).toBeNull();
  });

  it("keeps the copyright line with the recorded identity", () => {
    renderFooter();
    expect(
      screen.getByText(`© 2026 ${profile.name} · ${profile.role}`),
    ).toBeInTheDocument();
  });
});
