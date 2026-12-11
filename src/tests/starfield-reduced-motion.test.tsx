/**
 * Starfield under prefers-reduced-motion: a single static composition —
 * no animation loop, no pointer listeners, no shooting stars.
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { Starfield } from "../components/Starfield.tsx";

beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Starfield (reduced motion)", () => {
  it("draws one static frame and never starts a loop or parallax listener", () => {
    const counts = { clearRect: 0 };
    const ctx = new Proxy(
      {},
      {
        get(_target, prop) {
          if (prop === "createLinearGradient") return () => ({ addColorStop: () => {} });
          return () => {
            if (prop === "clearRect") counts.clearRect += 1;
          };
        },
        set: () => true,
      },
    );
    HTMLCanvasElement.prototype.getContext = (() =>
      ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    const raf = vi.spyOn(window, "requestAnimationFrame");
    const addListener = vi.spyOn(window, "addEventListener");
    const { container } = render(<Starfield />);

    expect(container.querySelector("canvas")).not.toBeNull();
    expect(counts.clearRect).toBe(1);
    expect(raf).not.toHaveBeenCalled();
    const pointerListeners = addListener.mock.calls.filter(([type]) => type === "pointermove");
    expect(pointerListeners).toHaveLength(0);
  });
});
