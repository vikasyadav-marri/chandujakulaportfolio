/**
 * Skills showcase — the S7 card grid. Every number, label and chip traces
 * back to src/data/portfolio.ts; brand marks stay hidden from AT; and the
 * component never claims skill levels (no bars, percentages or stars).
 */

// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { skillGroups, skillsSection } from "../data/portfolio.ts";
import { Skills } from "../components/Skills.tsx";

function leafTexts(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("*"))
    .filter((el) => el.children.length === 0)
    .map((el) => el.textContent ?? "");
}

describe("Skills showcase", () => {
  const groups = Object.entries(skillGroups);
  const totalTools = groups.reduce((sum, [, items]) => sum + items.length, 0);

  it("renders exactly one card per group, in data order", () => {
    const { container } = render(<Skills />);
    const h3s = Array.from(container.querySelectorAll("article h3"));
    expect(h3s.map((h) => h.textContent)).toEqual(groups.map(([group]) => group));
  });

  it("shows the derived totals in the eyebrow aside", () => {
    render(<Skills />);
    expect(
      screen.getByText(`${groups.length} groups · ${totalTools} technologies`),
    ).toBeInTheDocument();
  });

  it("pads each group's card count to two digits", () => {
    render(<Skills />);
    for (const [, items] of groups) {
      const padded = String(items.length).padStart(2, "0");
      expect(screen.getAllByText(padded).length).toBeGreaterThanOrEqual(1);
    }
  });

  it("renders every tool label exactly once across the cards", () => {
    const { container } = render(<Skills />);
    const leaves = leafTexts(container);
    const allTools = groups.flatMap(([, items]) => items);
    for (const tool of allTools) {
      expect(leaves.filter((t) => t === tool)).toHaveLength(1);
    }
  });

  it("labels each chip list for the group and hides brand marks from AT", () => {
    const { container } = render(<Skills />);
    for (const [group, items] of groups) {
      const list = screen.getByRole("list", { name: `${group} tools` });
      expect(within(list).getAllByRole("listitem")).toHaveLength(items.length);
      for (const svg of Array.from(list.querySelectorAll("svg"))) {
        expect(svg.getAttribute("aria-hidden")).toBe("true");
      }
    }
    // Every chip is the shared ToolChip surface (brand mark or text-only).
    expect(container.querySelectorAll(".icon-chip").length).toBe(totalTools);
  });

  it("claims no proficiency levels — no stars, bars or percentages", () => {
    const { container } = render(<Skills />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\d+%/);
    expect(text).not.toMatch(/★/);
    expect(text).not.toMatch(/intermediate|advanced|expert/i);
  });

  it("keeps the honest description from the approved portfolio data", () => {
    render(<Skills />);
    expect(screen.getByText(skillsSection.description)).toBeInTheDocument();
  });
});
