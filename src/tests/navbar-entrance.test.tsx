/**
 * Navbar entrance regression (Phase 7) — the real-browser audit found the
 * fixed header stuck at its mount-hidden keyframes after the intro skip
 * handover. This harness reproduces the exact flip: header mounts with
 * `entered=false`, then the intro finish flips it to true mid-lifetime.
 */

// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { IntroContext } from "../hooks/introContext.ts";
import { Navbar } from "../components/Navbar.tsx";

function Harness() {
  const [entered, setEntered] = useState(false);
  const finish = () => setEntered(true);
  return (
    <IntroContext.Provider
      value={{
        playing: !entered,
        entered,
        setEntered,
        finish,
        replay: () => {},
        sound: true,
        setSound: () => {},
        run: 0,
        hasIntro: true,
      }}
    >
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
      <button type="button" onClick={finish}>
        finish intro
      </button>
    </IntroContext.Provider>
  );
}

describe("Navbar entrance after the intro handover", () => {
  it("renders hidden while the intro plays and animates in after finish", async () => {
    render(<Harness />);
    const header = document.querySelector("header")!;
    expect(header.getAttribute("style")).toContain("opacity: 0");
    fireEvent.click(screen.getByText("finish intro"));
    await waitFor(
      () => {
        const style = header.getAttribute("style") ?? "";
        expect(style).toContain("opacity: 1");
        expect(style).not.toContain("blur(10px)");
      },
      { timeout: 4000 },
    );
  });
});
