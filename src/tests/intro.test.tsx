/**
 * Cinematic intro — homepage behaviour: plays once per session, skip and
 * replay hand the page back, the soundtrack preference is respected, and the
 * sequence cleans up after itself. The audio module is mocked, so no Web
 * Audio is needed in jsdom.
 */

// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CinematicIntro } from "../components/intro/CinematicIntro.tsx";
import { IntroProvider } from "../hooks/useIntro.tsx";
import { INTRO_SEEN_CLASS, INTRO_SEEN_KEY, INTRO_SOUND_KEY, useIntro } from "../hooks/introContext.ts";
import { profile } from "../data/portfolio.ts";

const audio = vi.hoisted(() => ({
  audioUnlocked: vi.fn<() => Promise<boolean>>(),
  startSoundtrack: vi.fn(),
  stopSoundtrack: vi.fn(),
}));

vi.mock("../lib/cinematic-audio.ts", () => ({
  SCORE_CUE: {
    hops: [2.88, 3.1, 3.32, 3.54, 3.76, 3.98],
    converge: [3.7, 4.0, 4.25, 4.45],
    impact: 4.62,
    accent: 5.6,
    sweep: 6.3,
    end: 8,
  },
  audioUnlocked: audio.audioUnlocked,
  startSoundtrack: audio.startSoundtrack,
  stopSoundtrack: audio.stopSoundtrack,
}));

beforeAll(() => {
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
});

function Harness() {
  return (
    <IntroProvider>
      <CinematicIntro />
    </IntroProvider>
  );
}

function ReplayProbe() {
  const { replay } = useIntro();
  return (
    <button type="button" onClick={replay}>
      Replay probe
    </button>
  );
}

// jsdom's real rAF timestamps do not advance with fake timers, so the intro
// timeline would never progress. Stub rAF with a stepped 16ms clock driven by
// the fake timers themselves — the engine then sees a clean 0.016s dt.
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

beforeEach(() => {
  vi.useFakeTimers();
  stubAnimationFrame();
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.classList.remove(INTRO_SEEN_CLASS);
  document.documentElement.style.overflow = "";
  window.scrollTo = vi.fn();
  audio.audioUnlocked.mockReset();
  audio.audioUnlocked.mockResolvedValue(false); // autoplay blocked: only gestures may start
  audio.startSoundtrack.mockReset();
  audio.stopSoundtrack.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Cinematic intro", () => {
  it("plays on a first visit and locks the page behind the overlay", () => {
    render(<Harness />);
    expect(
      screen.getByRole("dialog", { name: `Intro: ${profile.name}, ${profile.role}` }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /skip intro/i })).toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("returns immediately when the intro was already seen this session", () => {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    render(<Harness />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("skip hands the page back, ends the sequence and remembers the session", async () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: /skip intro/i }));
    expect(document.documentElement.style.overflow).toBe("");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2600);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sessionStorage.getItem(INTRO_SEEN_KEY)).toBe("1");
    expect(document.documentElement.classList.contains(INTRO_SEEN_CLASS)).toBe(true);
  });

  it("finishes on its own and sets the session flag", async () => {
    render(<Harness />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9800);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sessionStorage.getItem(INTRO_SEEN_KEY)).toBe("1");
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("replay remounts the sequence and clears the session flag", async () => {
    render(
      <IntroProvider>
        <CinematicIntro />
        <ReplayProbe />
      </IntroProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9800);
    });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Replay probe" }));
    expect(sessionStorage.getItem(INTRO_SEEN_KEY)).toBeNull();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it("unmounting mid-sequence restores the page", () => {
    const { unmount } = render(<Harness />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("honours a stored mute preference", async () => {
    localStorage.setItem(INTRO_SOUND_KEY, "off");
    render(<Harness />);
    await act(async () => {});
    expect(audio.startSoundtrack).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Unmute intro soundtrack" })).toBeInTheDocument();
  });

  it("starts the soundtrack when allowed and the mute toggle stops it", async () => {
    audio.audioUnlocked.mockResolvedValue(true);
    render(<Harness />);
    await act(async () => {});
    expect(audio.startSoundtrack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Mute intro soundtrack" }));
    expect(audio.stopSoundtrack).toHaveBeenCalled();
    expect(localStorage.getItem(INTRO_SOUND_KEY)).toBe("off");

    fireEvent.click(screen.getByRole("button", { name: "Unmute intro soundtrack" }));
    expect(audio.startSoundtrack).toHaveBeenCalledTimes(2);
  });

  it("starts the soundtrack on the first gesture when autoplay is blocked", async () => {
    render(<Harness />);
    await act(async () => {});
    expect(audio.startSoundtrack).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body);
    expect(audio.startSoundtrack).toHaveBeenCalledTimes(1);
  });

  it("skipping never starts or unlocks the soundtrack", async () => {
    render(<Harness />);
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: /skip intro/i }));
    fireEvent.keyDown(document.body); // even a later gesture must not resurrect it
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(audio.startSoundtrack).not.toHaveBeenCalled();
  });
});
