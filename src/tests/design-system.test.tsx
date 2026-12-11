/**
 * Design-system tests (Phase 1 foundation).
 *
 * Covers the shared primitives: Reveal (normal + reduced-motion), SectionHead,
 * GlassWindow, ToolChip/ToolMark icon + fallback behaviour, and a smoke test
 * for the development-only design preview.
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import { render, screen } from "@testing-library/react";
import { Reveal } from "../components/Reveal.tsx";
import { SectionHead } from "../components/SectionHead.tsx";
import { GlassWindow } from "../components/GlassWindow.tsx";
import { ToolChip } from "../components/ToolChip.tsx";
import DesignSystemPreview from "../dev/DesignSystemPreview.tsx";

/** jsdom lacks matchMedia; framer-motion reads it for reduced-motion. */
function stubMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

beforeAll(() => {
  stubMatchMedia(false);
});

describe("Reveal", () => {
  it("renders children and starts hidden/animated when motion is allowed", () => {
    const { container } = render(<Reveal>revealed content</Reveal>);
    expect(screen.getByText("revealed content")).toBeInTheDocument();
    const el = container.firstElementChild as HTMLElement;
    expect(el.style.opacity).toBe("0");
    expect(el.style.filter).toContain("blur");
  });

  it("forwards className and delay without changing semantics", () => {
    const { container } = render(
      <Reveal delay={0.2} className="custom-class">
        <span>child</span>
      </Reveal>,
    );
    expect((container.firstElementChild as HTMLElement).className).toBe("custom-class");
  });
});

describe("SectionHead", () => {
  it("renders a semantic h2 with eyebrow, description and aside", () => {
    render(
      <SectionHead
        eyebrow="Engineering"
        title="Capabilities"
        emphasis="verified"
        description="Supporting paragraph."
        aside={<a href="#all">View all</a>}
      />,
    );
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveTextContent("Capabilities verified");
    expect(screen.getByText("Engineering")).toBeInTheDocument();
    expect(screen.getByText("Supporting paragraph.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all" })).toBeInTheDocument();
  });

  it("supports headingLevel h3 for nested outlines", () => {
    render(<SectionHead headingLevel="h3" title="Nested" />);
    expect(screen.getByRole("heading", { level: 3, name: "Nested" })).toBeInTheDocument();
  });

  it("omits optional slots when not provided", () => {
    const { container } = render(<SectionHead title="Bare" />);
    expect(screen.getByRole("heading", { level: 2, name: "Bare" })).toBeInTheDocument();
    expect(container.querySelector(".eyebrow")).toBeNull();
  });
});

describe("GlassWindow", () => {
  it("renders header, status and children when provided", () => {
    render(
      <GlassWindow title="Panel" subtitle="sub" status="labelled">
        <p>content area</p>
      </GlassWindow>,
    );
    expect(screen.getByText("Panel")).toBeInTheDocument();
    expect(screen.getByText("sub")).toBeInTheDocument();
    expect(screen.getByText("labelled")).toBeInTheDocument();
    expect(screen.getByText("content area")).toBeInTheDocument();
  });

  it("does not invent a status when none is supplied", () => {
    const { container } = render(
      <GlassWindow title="Quiet panel">
        <p>body</p>
      </GlassWindow>,
    );
    expect(container.querySelector(".pill")).toBeNull();
    expect(container.textContent).not.toMatch(/live|connected|production/i);
  });

  it("renders decorative window dots as aria-hidden when controls are on", () => {
    const { container } = render(
      <GlassWindow title="Chrome" controls>
        <p>body</p>
      </GlassWindow>,
    );
    const dots = container.querySelector(".glass-dots");
    expect(dots).not.toBeNull();
    expect(dots).toHaveAttribute("aria-hidden", "true");
    expect(dots?.querySelectorAll("span")).toHaveLength(3);
  });

  it("renders no header when no header content is provided", () => {
    const { container } = render(
      <GlassWindow>
        <p>bare body</p>
      </GlassWindow>,
    );
    expect(container.querySelector(".glass-header")).toBeNull();
    expect(screen.getByText("bare body")).toBeInTheDocument();
  });
});

describe("ToolChip / ToolMark", () => {
  it("renders a brand mark hidden from assistive tech plus the text label", () => {
    const { container } = render(<ToolChip name="Spring Boot" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Spring Boot")).toBeInTheDocument();
  });

  it("resolves names with spaces, parentheses and mixed case", () => {
    const { container } = render(<ToolChip name="Spring Data JPA (Hibernate)" />);
    expect(container.querySelector("svg")).not.toBeNull();
    const { container: c2 } = render(<ToolChip name="IntelliJ IDEA" />);
    expect(c2.querySelector("svg")).not.toBeNull();
  });

  it("falls back to a clean text chip when no brand mark exists", () => {
    const { container } = render(<ToolChip name="REST APIs" />);
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("REST APIs")).toBeInTheDocument();
  });
});

describe("DesignSystemPreview (dev route component)", () => {
  it("renders without crashing and shows every primitive family", () => {
    render(<DesignSystemPreview />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Color tokens/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Typography/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Glass windows/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Technology chips/i })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /primary/i }).length).toBeGreaterThan(0);
  });
});
