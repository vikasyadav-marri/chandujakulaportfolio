import { MotionConfig } from "framer-motion";
import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";
import {
  INTRO_SEEN_CLASS,
  INTRO_SEEN_KEY,
  INTRO_SOUND_KEY,
  IntroContext,
} from "./introContext.ts";

function read(fn: () => string | null): string | null {
  try {
    return fn();
  } catch {
    return null; // storage can be unavailable (private mode, blocked cookies)
  }
}

function write(fn: () => void) {
  try {
    fn();
  } catch {
    /* the intro still works without memory of it */
  }
}

function markIntroSeen() {
  write(() => sessionStorage.setItem(INTRO_SEEN_KEY, "1"));
  document.documentElement.classList.add(INTRO_SEEN_CLASS);
}

function clearIntroSeen() {
  write(() => sessionStorage.removeItem(INTRO_SEEN_KEY));
  document.documentElement.classList.remove(INTRO_SEEN_CLASS);
}

/**
 * Homepage intro state: session flag, sound preference, replay.
 * The cinematic overlay itself lives in components/intro/CinematicIntro.
 */
export function IntroProvider({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState(true);
  const [entered, setEntered] = useState(false);
  const [sound, setSoundState] = useState(true);
  const [run, setRun] = useState(0);

  // Decide before the first paint: returning visitors in this session and
  // reduced-motion visitors go straight to the page. The stored soundtrack
  // preference (localStorage, default on) is restored here too.
  useLayoutEffect(() => {
    const seen = read(() => sessionStorage.getItem(INTRO_SEEN_KEY)) === "1";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seen || reduce) {
      markIntroSeen();
      setPlaying(false);
      setEntered(true);
    }
    setSoundState(read(() => localStorage.getItem(INTRO_SOUND_KEY)) !== "off");
  }, []);

  const finish = useCallback(() => {
    markIntroSeen();
    setPlaying(false);
    setEntered(true);
  }, []);

  const replay = useCallback(() => {
    clearIntroSeen();
    window.scrollTo({ top: 0 });
    setEntered(false);
    setRun((r) => r + 1);
    setPlaying(true);
  }, []);

  const setSound = useCallback((value: boolean) => {
    write(() => localStorage.setItem(INTRO_SOUND_KEY, value ? "on" : "off"));
    setSoundState(value);
  }, []);

  return (
    <IntroContext.Provider
      value={{ playing, entered, setEntered, finish, replay, sound, setSound, run, hasIntro: true }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </IntroContext.Provider>
  );
}
