import { createContext, useContext } from "react";

/** sessionStorage: the cinematic intro plays once per browser session. */
export const INTRO_SEEN_KEY = "cj-intro-seen";

/** localStorage: "on" | "off" — the intro soundtrack preference (default on). */
export const INTRO_SOUND_KEY = "cj-sound";

/** Class the pre-paint guard in index.html adds when the intro has been seen. */
export const INTRO_SEEN_CLASS = "cj-intro-seen";

export type IntroContextValue = {
  /** The cinematic overlay is running. */
  playing: boolean;
  /** The page beneath may animate in: set at the emerge cue, or immediately when skipped. */
  entered: boolean;
  setEntered: (value: boolean) => void;
  /** Ends the intro for this session (called at the done cue). */
  finish: () => void;
  /** Runs the sequence again from zero — scrolls to top and remounts it. */
  replay: () => void;
  /** Soundtrack preference; persisted to localStorage. */
  sound: boolean;
  setSound: (value: boolean) => void;
  /** Increments on every replay so the sequence remounts. */
  run: number;
  /** False outside IntroProvider (e.g. on /mcp) so only the homepage offers replay. */
  hasIntro: boolean;
};

export const IntroContext = createContext<IntroContextValue>({
  playing: false,
  entered: true,
  setEntered: () => {},
  finish: () => {},
  replay: () => {},
  sound: true,
  setSound: () => {},
  run: 0,
  hasIntro: false,
});

export function useIntro() {
  return useContext(IntroContext);
}
