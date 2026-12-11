// @vitest-environment jsdom
/**
 * TestReport — resume-backed architecture specification window. Every detail
 * comes from src/data/portfolio.ts, with no invented metrics or fake test runs.
 */

import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TestReport } from "../components/TestReport.tsx";
import { architectureSpecReport } from "../data/portfolio.ts";

describe("TestReport (Architecture specs)", () => {
  it("shows the recorded architectural values from portfolio data", () => {
    render(<TestReport />);
    for (const row of architectureSpecReport.rows) {
      expect(screen.getByText(row.label)).toBeInTheDocument();
      expect(screen.getByText(row.value)).toBeInTheDocument();
    }
  });

  it("is labelled as resume-backed without claiming synthetic metrics", () => {
    render(<TestReport />);
    expect(screen.getByText(architectureSpecReport.status)).toBeInTheDocument();
    expect(screen.getByText("Architecture focus:")).toBeInTheDocument();
    expect(screen.getByText("Honesty note:")).toBeInTheDocument();
  });

  it("shows the layer responsibility notes", () => {
    render(<TestReport />);
    for (const spec of architectureSpecReport.layerSpecs) {
      expect(screen.getByText(spec.label)).toBeInTheDocument();
    }
  });
});
