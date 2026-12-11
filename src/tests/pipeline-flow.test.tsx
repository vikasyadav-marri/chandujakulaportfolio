// @vitest-environment jsdom
/**
 * PipelineFlow — Library Management System architecture illustration.
 * Stage names, order, annotations and query chips must match the documented
 * project data, and the window must be explicitly labelled as an illustration.
 */

import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { PipelineFlow } from "../components/PipelineFlow.tsx";
import { pipelineIllustration } from "../data/portfolio.ts";

describe("PipelineFlow", () => {
  it("renders the documented API & service path in order", () => {
    render(<PipelineFlow />);
    const rail = screen.getByRole("list", { name: /API & service path steps/i });
    const titles = within(rail)
      .getAllByRole("listitem")
      .map((li) => li.querySelector(".font-display")?.textContent);
    expect(titles).toEqual(["HTTP Request", "Jakarta Validation", "Controller", "Service & Mapper"]);
  });

  it("renders the persistence & error handling path with JPA query chips", () => {
    render(<PipelineFlow />);
    const rail = screen.getByRole("list", { name: /Persistence & error handling steps/i });
    const titles = within(rail)
      .getAllByRole("listitem")
      .map((li) => li.querySelector(".font-display")?.textContent);
    expect(titles).toEqual(["Repository (JPA)", "MySQL & Global Errors"]);
    for (const chip of ["Filter by Author", "Filter by Category", "Sort by Title", "Sort by Price"]) {
      expect(within(rail).getByText(chip)).toBeInTheDocument();
    }
  });

  it("numbers the steps continuously across the two rails", () => {
    render(<PipelineFlow />);
    for (const step of ["01", "02", "03", "04", "05", "06"]) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
  });

  it("labels itself as an architecture illustration, not a live run", () => {
    render(<PipelineFlow />);
    expect(screen.getByText("architecture illustration")).toBeInTheDocument();
    expect(screen.getByText(/not a live backend run/i)).toBeInTheDocument();
  });

  it("links to the Library Management System case study", () => {
    render(<PipelineFlow />);
    const link = screen.getByRole("link", { name: /case study/i });
    expect(link).toHaveAttribute("href", pipelineIllustration.linkHref);
  });
});
