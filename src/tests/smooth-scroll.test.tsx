/**
 * Managed smooth scrolling (Phase 4) — lifecycle and anchor interception,
 * with the Lenis constructor mocked. These are unit tests: they verify the
 * number of instances, the rAF cleanup, the reduced-motion guard and the
 * conservative click rules; whether the animation *feels* right is a manual
 * browser check.
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";

const lenisMock = vi.hoisted(() => ({
  instances: [] as Array<{
    options: Record<string, unknown>;
    raf: ReturnType<typeof vi.fn>;
    scrollTo: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }>,
}));

vi.mock("lenis", () => {
  class LenisMock {
    options: Record<string, unknown>;
    raf = vi.fn();
    scrollTo = vi.fn();
    stop = vi.fn();
    start = vi.fn();
    destroy = vi.fn();
    constructor(options: Record<string, unknown> = {}) {
      this.options = options;
      lenisMock.instances.push(this);
    }
  }
  return { default: LenisMock };
});

import {
  attachSmoothAnchorHandler,
  initSmoothScroll,
  isSmoothScrollActive,
  pauseSmoothScroll,
  smoothScrollTo,
} from "../lib/smoothScroll.ts";
import { useSmoothScroll } from "../hooks/useSmoothScroll.ts";

let reduceFlag = false;

Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reduceFlag : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

beforeEach(() => {
  lenisMock.instances.length = 0;
  reduceFlag = false;
  pauseSmoothScroll(false);
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("managed Lenis lifecycle", () => {
  it("creates one instance with a single rAF loop and cleans up idempotently", async () => {
    const dispose = initSmoothScroll();
    const noop = initSmoothScroll();
    expect(lenisMock.instances).toHaveLength(1);
    const inst = lenisMock.instances[0];
    expect(isSmoothScrollActive()).toBe(true);
    expect(inst.options).toMatchObject({ duration: 1.15, smoothWheel: true });

    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    expect(inst.raf).toHaveBeenCalled();
    const rafCalls = inst.raf.mock.calls.length;

    // The second caller only got a no-op cleanup — it must not destroy.
    noop();
    expect(inst.destroy).not.toHaveBeenCalled();

    dispose();
    expect(inst.destroy).toHaveBeenCalledTimes(1);
    expect(isSmoothScrollActive()).toBe(false);

    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    expect(inst.raf.mock.calls.length).toBe(rafCalls);

    dispose();
    expect(inst.destroy).toHaveBeenCalledTimes(1);
  });

  it("scrolls through the managed instance only while it is running", () => {
    const el = document.createElement("div");
    expect(smoothScrollTo(el)).toBe(false);

    const dispose = initSmoothScroll();
    expect(smoothScrollTo(el, { immediate: true })).toBe(true);
    expect(lenisMock.instances[0].scrollTo).toHaveBeenCalledWith(el, {
      offset: -88,
      immediate: true,
    });

    dispose();
    expect(smoothScrollTo(el)).toBe(false);
  });

  it("never initializes under prefers-reduced-motion", () => {
    reduceFlag = true;
    const Harness = () => {
      useSmoothScroll();
      return null;
    };
    const first = render(<Harness />);
    expect(lenisMock.instances).toHaveLength(0);
    first.unmount();

    reduceFlag = false;
    const second = render(<Harness />);
    expect(lenisMock.instances).toHaveLength(1);
    second.unmount();
    expect(lenisMock.instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it("stops while an overlay locks the page and resumes after", () => {
    const dispose = initSmoothScroll();
    const inst = lenisMock.instances[0];

    pauseSmoothScroll(true);
    expect(inst.stop).toHaveBeenCalledTimes(1);
    pauseSmoothScroll(false);
    expect(inst.start).toHaveBeenCalledTimes(1);

    dispose();
    pauseSmoothScroll(true);
    expect(inst.stop).toHaveBeenCalledTimes(1);
    pauseSmoothScroll(false);
  });

  it("applies a lock requested before the instance exists (intro child effect)", () => {
    pauseSmoothScroll(true);
    const dispose = initSmoothScroll();
    expect(lenisMock.instances[0].stop).toHaveBeenCalledTimes(1);

    pauseSmoothScroll(false);
    expect(lenisMock.instances[0].start).toHaveBeenCalledTimes(1);
    dispose();
  });
});

describe("anchor interception", () => {
  function setupDom() {
    document.body.innerHTML = `
      <a id="cta" href="#work">go</a>
      <a id="missing" href="#nope">missing</a>
      <a id="download" href="#work" download>download</a>
      <a id="external" href="https://example.com/#work">external</a>
      <a id="mail" href="mailto:x@example.com">mail</a>
      <a id="blank" href="#work" target="_blank">blank</a>
      <div id="work">work section</div>
    `;
  }

  it("glides pointer clicks on same-page anchors and records history", () => {
    setupDom();
    const dispose = initSmoothScroll();
    const detach = attachSmoothAnchorHandler();
    const push = vi.spyOn(window.history, "pushState");

    fireEvent.click(document.getElementById("cta")!, { detail: 1 });

    expect(lenisMock.instances[0].scrollTo).toHaveBeenCalledTimes(1);
    expect(lenisMock.instances[0].scrollTo).toHaveBeenCalledWith(
      document.getElementById("work"),
      { offset: -88, immediate: false },
    );
    expect(push).toHaveBeenCalledWith(null, "", "#work");

    push.mockRestore();
    detach();
    dispose();
  });

  it("leaves keyboard activation (detail 0) to native behavior", () => {
    setupDom();
    const dispose = initSmoothScroll();
    const detach = attachSmoothAnchorHandler();

    const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 });
    document.getElementById("cta")!.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(lenisMock.instances[0].scrollTo).not.toHaveBeenCalled();

    detach();
    dispose();
  });

  it("never touches modified, non-primary, download, blank-target or missing anchors", () => {
    setupDom();
    const dispose = initSmoothScroll();
    const detach = attachSmoothAnchorHandler();

    fireEvent.click(document.getElementById("cta")!, { detail: 1, ctrlKey: true });
    fireEvent.click(document.getElementById("cta")!, { detail: 1, button: 1 });
    fireEvent.click(document.getElementById("missing")!, { detail: 1 });
    fireEvent.click(document.getElementById("download")!, { detail: 1 });
    fireEvent.click(document.getElementById("blank")!, { detail: 1 });

    expect(lenisMock.instances[0].scrollTo).not.toHaveBeenCalled();

    detach();
    dispose();
  });

  it("never intercepts external or mailto links", () => {
    setupDom();
    const dispose = initSmoothScroll();
    const detach = attachSmoothAnchorHandler();
    // Stop jsdom's unimplemented top-level navigation. Our document-level
    // handler still sees the event first (document listeners run before
    // window listeners, and the default is only cancelled here).
    const stopNav = (e: Event) => e.preventDefault();
    window.addEventListener("click", stopNav);

    fireEvent.click(document.getElementById("external")!, { detail: 1 });
    fireEvent.click(document.getElementById("mail")!, { detail: 1 });

    window.removeEventListener("click", stopNav);
    expect(lenisMock.instances[0].scrollTo).not.toHaveBeenCalled();

    detach();
    dispose();
  });

  it("does nothing while not running, and detaching stops interception", () => {
    setupDom();
    const detach = attachSmoothAnchorHandler();
    const push = vi.spyOn(window.history, "pushState");

    const event = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    document.getElementById("cta")!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(push).not.toHaveBeenCalled();

    const dispose = initSmoothScroll();
    detach();
    fireEvent.click(document.getElementById("cta")!, { detail: 1 });
    expect(lenisMock.instances[0].scrollTo).not.toHaveBeenCalled();

    push.mockRestore();
    dispose();
  });
});
