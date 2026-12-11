/**
 * Starfield — loop lifecycle. The canvas must draw while on screen, stop
 * drawing when paused, and fully release its loop on unmount. jsdom has no
 * 2D context, so these tests drive a call-counting fake context.
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { Starfield } from "../components/Starfield.tsx";

function stubMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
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

function stub2dContext() {
  const counts = { clearRect: 0, arc: 0 };
  const ctx = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "createLinearGradient") {
          return () => ({ addColorStop: () => {} });
        }
        return () => {
          if (prop === "clearRect") counts.clearRect += 1;
          if (prop === "arc") counts.arc += 1;
        };
      },
      set: () => true,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() =>
    ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  return counts;
}

// jsdom's rAF timestamps do not advance under fake timers; stub a stepped clock.
let rAFClock = 0;
function stubAnimationFrame() {
  rAFClock = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) =>
    window.setTimeout(() => {
      rAFClock += 16;
      cb(rAFClock);
    }, 16),
  );
  vi.stubGlobal("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
}

beforeAll(() => {
  stubMatchMedia();
});

beforeEach(() => {
  vi.useFakeTimers();
  stubAnimationFrame();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Starfield", () => {
  it("renders a decorative, pointer-transparent canvas and draws while visible", async () => {
    const counts = stub2dContext();
    const { container } = render(<Starfield />);
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(canvas?.className).toContain("pointer-events-none");
    await vi.advanceTimersByTimeAsync(64);
    expect(counts.clearRect).toBeGreaterThan(0);
  });

  it("stops drawing when paused and resumes when unpaused", async () => {
    const counts = stub2dContext();
    const { rerender } = render(<Starfield paused />);
    await vi.advanceTimersByTimeAsync(64);
    expect(counts.clearRect).toBe(0);
    rerender(<Starfield paused={false} />);
    await vi.advanceTimersByTimeAsync(64);
    expect(counts.clearRect).toBeGreaterThan(0);
  });

  it("stops the loop on unmount", async () => {
    const counts = stub2dContext();
    const { unmount } = render(<Starfield />);
    await vi.advanceTimersByTimeAsync(32);
    const drawn = counts.clearRect;
    expect(drawn).toBeGreaterThan(0);
    unmount();
    await vi.advanceTimersByTimeAsync(200);
    expect(counts.clearRect).toBe(drawn);
  });

  it("renders safely when no 2D context exists", () => {
    HTMLCanvasElement.prototype.getContext = (() =>
      null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const { container, unmount } = render(<Starfield />);
    expect(container.querySelector("canvas")).not.toBeNull();
    unmount();
  });
});
