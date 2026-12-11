/**
 * Contact — cinematic panel, honest engagement cards and copy-to-clipboard
 * feedback. Also encodes the honesty fixes: the unsupported "replies within
 * 48 hours" pledge is gone, and every action is a real link.
 */

// @vitest-environment jsdom
import { afterAll, describe, expect, it, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { profile } from "../data/portfolio.ts";
import { Contact } from "../components/Contact.tsx";

const writeText = vi.fn();

Object.defineProperty(navigator, "clipboard", {
  configurable: true,
  value: { writeText },
});

afterAll(() => {
  // Restore (possibly empty) clipboard representation for other suites.
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
});

beforeEach(() => {
  writeText.mockReset();
});

describe("Contact panel", () => {
  it("keeps the heading, verified-email link and open-to badge", () => {
    render(<Contact />);
    expect(
      screen.getByRole("heading", { level: 2, name: /Let's build something/i }),
    ).toBeInTheDocument();
    const mailto = screen.getByRole("link", { name: profile.email });
    expect(mailto).toHaveAttribute("href", `mailto:${profile.email}`);
    expect(screen.getByText(profile.openTo)).toBeInTheDocument();
  });

  it("never promises a response time", () => {
    const { container } = render(<Contact />);
    expect(container.textContent).not.toMatch(/48 hours|within \d+ hours|we.th reply/i);
  });

  it("declares distinct copy states and resets after 1.6s", async () => {
    vi.useFakeTimers();
    try {
      writeText.mockResolvedValue(undefined);
      render(<Contact />);
      const button = screen.getByRole("button", { name: "Copy email address" });

      await act(async () => {
        fireEvent.click(button);
      });
      expect(writeText).toHaveBeenCalledWith(profile.email);
      expect(screen.getByRole("button", { name: "Email copied" })).toBeInTheDocument();
      expect(screen.getByText("Copied")).toBeInTheDocument();

      await act(async () => {
        vi.advanceTimersByTime(1600);
      });
      expect(screen.getByRole("button", { name: "Copy email address" })).toBeInTheDocument();
      expect(screen.getByText("Copy")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows explicit failure feedback when the clipboard is unavailable", async () => {
    vi.useFakeTimers();
    try {
      writeText.mockRejectedValueOnce(new Error("NotAllowedError"));
      render(<Contact />);
      const button = screen.getByRole("button", { name: "Copy email address" });

      await act(async () => {
        fireEvent.click(button);
      });
      expect(screen.getByRole("button", { name: "Could not copy email" })).toBeInTheDocument();
      expect(screen.getByText("Copy failed")).toBeInTheDocument();

      await act(async () => {
        vi.advanceTimersByTime(1600);
      });
      expect(screen.getByRole("button", { name: "Copy email address" })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Professional engagement cards", () => {
  it("offers career contact through real channels", () => {
    render(<Contact />);
    expect(screen.getByRole("heading", { level: 3, name: "Career opportunities" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Email about a role" }),
    ).toHaveAttribute("href", `mailto:${profile.email}`);
    expect(screen.getByRole("link", { name: "Reach on LinkedIn" })).toHaveAttribute(
      "href",
      profile.links.linkedin,
    );
    expect(
      screen.getByRole("link", { name: `Call ${profile.phone}` }),
    ).toHaveAttribute("href", profile.phoneHref);
    const resume = screen.getByRole("link", { name: "Resume (PDF)" });
    expect(resume).toHaveAttribute("download");
    expect(resume).not.toHaveAttribute("target");
  });

  it("routes collaboration to GitHub and the real MCP playground", () => {
    render(<Contact />);
    expect(screen.getByRole("heading", { level: 3, name: "Code & API preview" })).toBeInTheDocument();
    const github = screen.getByRole("link", { name: "View GitHub" });
    expect(github).toHaveAttribute("href", profile.links.github);
    expect(github).toHaveAttribute("target", "_blank");
    const mcp = screen.getByRole("link", { name: "Try the MCP playground" });
    expect(mcp).toHaveAttribute("href", "/mcp");
    expect(mcp).not.toHaveAttribute("target"); // internal route — same tab
    const work = screen.getByRole("link", { name: "Browse the work" });
    expect(work).toHaveAttribute("href", "#work");
  });

  it("keeps the recorded location, role and phone in the footer line", () => {
    render(<Contact />);
    expect(screen.getByText(new RegExp(`Based in ${profile.location}`))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: profile.phone })).toHaveAttribute("href", profile.phoneHref);
  });
});
