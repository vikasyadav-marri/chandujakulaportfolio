/**
 * Education & credentials — renders strictly from src/data/portfolio.ts.
 * When `experience` is empty, no fake work timeline renders.
 */

// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { certifications, education, experience, experienceSection } from "../data/portfolio.ts";
import { Experience } from "../components/Experience.tsx";

describe("Experience & education section", () => {
  it("keeps the section anchor and accessible name", () => {
    render(<Experience />);
    const section = document.getElementById("experience");
    expect(section).not.toBeNull();
    expect(section).toHaveAttribute("aria-label", "Education and certifications");
  });

  it("omits a fake professional experience timeline when experience is empty", () => {
    render(<Experience />);
    expect(experience).toHaveLength(0);
    expect(screen.queryByRole("heading", { level: 3, name: "Professional experience" })).toBeNull();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("keeps the left rail head and subsection headings honest", () => {
    render(<Experience />);
    expect(
      screen.getByRole("heading", { level: 2, name: /Where I study/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Education" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 3, name: "Certifications" }),
    ).toBeInTheDocument();
  });
});

describe("Education & certifications", () => {
  it("shows the recorded degree verbatim with the exact period and location, and no CGPA", () => {
    render(<Experience />);
    expect(screen.getByText(education.degree)).toBeInTheDocument();
    expect(screen.getByText(education.school)).toBeInTheDocument();
    expect(screen.getByText(education.location)).toBeInTheDocument();
    expect(screen.getByText(education.period)).toBeInTheDocument();
    expect(document.body.textContent ?? "").not.toMatch(/\b(cgpa|gpa)\b/i);
  });

  it("never claims the degree is already completed or conferred", () => {
    render(<Experience />);
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/graduated|conferr|completed|degree (awarded|received)/i);
  });

  it("renders every certification", () => {
    render(<Experience />);
    for (const cert of certifications) {
      expect(screen.getByText(cert)).toBeInTheDocument();
    }
  });

  it("keeps the certification verification note", () => {
    render(<Experience />);
    expect(screen.getAllByText(experienceSection.certificationsNote)).toHaveLength(1);
  });
});
