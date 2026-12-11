// @vitest-environment jsdom
/**
 * Engineering — the capability rail doubles as the workflow sequence.
 * Full ARIA tabs: roving tabindex, Arrow keys, Home/End. All content comes
 * from `capabilities` in portfolio data.
 */

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Engineering } from "../components/Engineering.tsx";
import { capabilities } from "../data/portfolio.ts";

describe("Engineering", () => {
  it("lists every capability as a tab in workflow order", () => {
    render(<Engineering />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(
      capabilities.map((c) => expect.stringContaining(c.name)),
    );
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
  });

  it("starts on the first capability and shows its data", () => {
    render(<Engineering />);
    const tab = screen.getByRole("tab", { name: /REST APIs & Spring Boot/i });
    expect(tab).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("heading", { level: 3 })).toHaveTextContent(
      "REST APIs & Spring Boot",
    );
    expect(within(panel).getByText(capabilities[0].summary)).toBeInTheDocument();
    const link = within(panel).getByRole("link", { name: /Library Management System/ });
    expect(link).toHaveAttribute("href", "#project-library-management-system");
  });

  it("switches capabilities on click and keeps aria-selected in sync", () => {
    render(<Engineering />);
    fireEvent.click(screen.getByRole("tab", { name: /Database & persistence/i }));
    expect(screen.getByRole("tab", { name: /Database & persistence/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /REST APIs & Spring Boot/i })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Database & persistence",
    );
  });

  it("supports arrow-key navigation with roving tabindex", () => {
    render(<Engineering />);
    const first = screen.getByRole("tab", { name: /REST APIs & Spring Boot/i });
    first.focus();

    fireEvent.keyDown(first, { key: "ArrowDown" });
    const second = screen.getByRole("tab", { name: /Layered architecture & DTOs/i });
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(second);
    expect(first).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(second, { key: "End" });
    const last = screen.getByRole("tab", { name: /Tooling & CS fundamentals/i });
    expect(last).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(last, { key: "Home" });
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(first);
  });

  it("connects the tab to its panel with aria wiring", () => {
    render(<Engineering />);
    const tab = screen.getByRole("tab", { name: /Validation & exception handling/i });
    fireEvent.click(tab);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tab.id);
    expect(tab).toHaveAttribute("aria-controls", panel.id);
  });

  it("shows techniques and demonstrated projects for the selected capability", () => {
    render(<Engineering />);
    const tab = screen.getByRole("tab", { name: /Layered architecture & DTOs/i });
    fireEvent.click(tab);
    const panel = screen.getByRole("tabpanel");
    for (const technique of capabilities[1].techniques) {
      expect(within(panel).getByText(technique)).toBeInTheDocument();
    }
    for (const project of capabilities[1].projects) {
      expect(within(panel).getByRole("link", { name: new RegExp(project.title) })).toHaveAttribute(
        "href",
        `#project-${project.slug}`,
      );
      expect(within(panel).getByText(project.note)).toBeInTheDocument();
    }
  });
});
