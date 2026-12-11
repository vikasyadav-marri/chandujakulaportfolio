// @vitest-environment jsdom
/**
 * FeaturedWork — staged presentation must keep the case-study drawer
 * behavior, deep links, accessible names and honest illustration labels.
 */

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { FeaturedWork } from "../components/FeaturedWork.tsx";
import { featuredProjects } from "../data/portfolio.ts";

describe("FeaturedWork", () => {
  it("renders both featured projects with accessible names", () => {
    render(<FeaturedWork />);
    expect(featuredProjects).toHaveLength(2);
    for (const project of featuredProjects) {
      expect(
        screen.getByRole("article", { name: `${project.title} case summary` }),
      ).toBeInTheDocument();
    }
  });

  it("labels the visuals as conceptual illustrations with real repository paths", () => {
    render(<FeaturedWork />);
    expect(screen.getAllByText("Conceptual illustration")).toHaveLength(featuredProjects.length);
    for (const project of featuredProjects) {
      expect(project.imageAlt.startsWith("Conceptual illustration")).toBe(true);
      expect(screen.getByAltText(project.imageAlt)).toHaveAttribute("src", project.image);
    }
    expect(
      screen.getAllByText(featuredProjects[0].github.replace("https://github.com/", "")).length,
    ).toBeGreaterThanOrEqual(featuredProjects.length);
  });

  it("opens the correct case study from its visual and closes with Escape", () => {
    render(<FeaturedWork />);
    fireEvent.click(
      screen.getByRole("button", { name: "Open Library Management System case study" }),
    );
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Library Management System" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the same case study from the copy button", () => {
    render(<FeaturedWork />);
    const card = screen.getByRole("article", { name: "Banking Management System case summary" });
    fireEvent.click(within(card).getByRole("button", { name: "Case study" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Banking Management System");
  });

  it("keeps GitHub links intact and omits live demo buttons when no demo URL exists", () => {
    render(<FeaturedWork />);
    for (const project of featuredProjects) {
      const link = screen.getByRole("link", { name: `${project.title} on GitHub` });
      expect(link).toHaveAttribute("href", project.github);
      expect(link).toHaveAttribute("target", "_blank");
    }
    expect(screen.queryByRole("link", { name: /live demo/i })).toBeNull();
  });
});
