// Synthesized intro soundtrack — nothing is downloaded; the whole score is
// generated with the Web Audio API and synced to the shared intro timeline.
// One ~8 second arc in A minor pentatonic: a faint air bed, mallets that climb
// as the agent pipeline activates, a converge swell, one low impact that
// blooms into a warm chord under the name, a rising bell fourth under the
// title, and a shimmer for the light pass.
//
// Browsers only allow audio after a user gesture, so callers pass the current
// timeline position as `offset`: cues already in the past are skipped and the
// rest stay in sync with the visuals.

/** Score timeline (seconds), shared with the visuals in components/intro. */
export const SCORE_CUE = {
  /** pipeline activations — one mallet note each */
  hops: [2.88, 3.1, 3.32, 3.54, 3.76, 3.98],
  /** convergence accents leading into the name */
  converge: [3.7, 4.0, 4.25, 4.45],
  /** the name lands */
  impact: 4.62,
  /** the title lands */
  accent: 5.6,
  /** the light pass travels across the name */
  sweep: 6.3,
  /** the score has fully decayed by here */
  end: 8,
} as const;

const LEVEL = 0.55; // present, never loud

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let live: AudioScheduledSourceNode[] = [];

function noiseBuffer(c: BaseAudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** Simple exponential-decay impulse response for the convolution space. */
function roomTail(c: BaseAudioContext, seconds: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
  }
  return buf;
}

/** Schedule the whole score against `t0`; returns every started source node. */
function scheduleScore(c: BaseAudioContext, out: AudioNode, t0: number, offset: number, intensity: number) {
  const started: AudioScheduledSourceNode[] = [];
  const at = (s: number) => t0 + Math.max(0, s - offset);
  const ahead = (s: number) => s >= offset - 0.05;

  const bus = c.createGain();
  bus.gain.value = LEVEL * intensity;
  bus.connect(out);

  const room = c.createConvolver(); // a soft medium space so the bloom can ring
  room.buffer = roomTail(c, 2.4);
  const roomGain = c.createGain();
  roomGain.gain.value = 0.26;
  room.connect(roomGain).connect(bus);

  const route = (node: AudioNode, wet = true) => {
    node.connect(bus);
    if (wet) node.connect(room);
  };

  /** Filtered noise shaped by an attack/decay envelope, sweeping its filter and pan. */
  const feather = (
    s: number,
    len: number,
    peakAt: number,
    gain: number,
    type: BiquadFilterType,
    f0: number,
    f1: number,
    panFrom = 0,
    panTo = 0,
    hardCut = false,
  ) => {
    if (!ahead(s + len)) return;
    const begin = Math.max(s, offset);
    const n = c.createBufferSource();
    n.buffer = noiseBuffer(c, len + 0.1);
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = type === "bandpass" ? 1.1 : 0.7;
    f.frequency.setValueAtTime(f0, at(s));
    f.frequency.exponentialRampToValueAtTime(f1, at(s + len));
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at(begin));
    if (s + peakAt > begin) g.gain.exponentialRampToValueAtTime(gain, at(s + peakAt));
    if (hardCut) g.gain.linearRampToValueAtTime(0.0001, at(s + len)); // swell stops dead on the downbeat
    else g.gain.exponentialRampToValueAtTime(0.0001, at(s + len));
    const p = c.createStereoPanner();
    p.pan.setValueAtTime(panFrom, at(s));
    p.pan.linearRampToValueAtTime(panTo, at(s + len));
    n.connect(f).connect(g).connect(p);
    route(p);
    n.start(at(begin));
    n.stop(at(s + len) + 0.05);
    started.push(n);
  };

  /** A soft mallet: triangle body with a quiet octave, closed off by a lowpass. */
  const mallet = (s: number, hz: number, gain: number, pan: number) => {
    if (!ahead(s)) return;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3200, at(s));
    lp.frequency.exponentialRampToValueAtTime(700, at(s) + 0.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, at(s));
    g.gain.exponentialRampToValueAtTime(gain, at(s) + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at(s) + 0.9);
    const p = c.createStereoPanner();
    p.pan.value = pan;
    lp.connect(g).connect(p);
    route(p);
    for (const [mult, type, lvl] of [[1, "triangle", 1], [2, "sine", 0.25]] as const) {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = hz * mult;
      const v = c.createGain();
      v.gain.value = lvl;
      o.connect(v).connect(lp);
      o.start(at(s));
      o.stop(at(s) + 0.95);
      started.push(o);
    }
  };

  /** A struck bell: sine with inharmonic partials that die away first. */
  const bell = (s: number, hz: number, gain: number, len: number, pan: number) => {
    if (!ahead(s)) return;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    route(p);
    for (const [ratio, lvl, decay] of [[1, 1, len], [2.76, 0.18, len * 0.35], [5.4, 0.06, len * 0.15]] as const) {
      const o = c.createOscillator();
      o.frequency.value = hz * ratio;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, at(s));
      g.gain.exponentialRampToValueAtTime(gain * lvl, at(s) + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, at(s) + decay);
      o.connect(g).connect(p);
      o.start(at(s));
      o.stop(at(s) + decay + 0.05);
      started.push(o);
    }
  };

  // 1. Air bed — the stars: silence should feel like space, not a dead page.
  feather(0.6, 4.0, 3.4, 0.05, "bandpass", 200, 880, -0.3, 0.3);

  // 2. Pipeline activations: mallets climbing A minor pentatonic (A C D E G A),
  //    panned left to right as the network wires itself up.
  const scale = [220, 261.63, 293.66, 329.63, 392, 440];
  scale.forEach((hz, i) => mallet(SCORE_CUE.hops[i], hz, 0.065, -0.55 + i * 0.22));

  // 3. Convergence: a reverse swell that breathes in and stops dead on the name.
  feather(3.88, SCORE_CUE.impact - 3.88, SCORE_CUE.impact - 3.88 - 0.02, 0.3, "bandpass", 460, 5400, 0.4, 0, true);

  // 4. The name: a soft low hit that blooms into a warm Am(add9) and rings out.
  if (ahead(SCORE_CUE.impact)) {
    const s = SCORE_CUE.impact;
    const kick = c.createOscillator();
    kick.frequency.setValueAtTime(84, at(s));
    kick.frequency.exponentialRampToValueAtTime(42, at(s) + 0.5);
    const kickGain = c.createGain();
    kickGain.gain.setValueAtTime(0.0001, at(s));
    kickGain.gain.exponentialRampToValueAtTime(0.65, at(s) + 0.008);
    kickGain.gain.exponentialRampToValueAtTime(0.0001, at(s) + 0.9);
    kick.connect(kickGain);
    route(kickGain, false);
    kick.start(at(s));
    kick.stop(at(s) + 0.95);
    started.push(kick);
    feather(s, 0.3, 0.004, 0.08, "lowpass", 1600, 260); // felt on the hit

    // The bloom: detuned saws behind a filter that opens on the hit and closes
    // slowly as the chord rings out.
    const ring = 3.1;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.6;
    lp.frequency.setValueAtTime(240, at(s));
    lp.frequency.exponentialRampToValueAtTime(2300, at(s) + 0.34);
    lp.frequency.exponentialRampToValueAtTime(420, at(s) + ring);
    const bloom = c.createGain();
    bloom.gain.setValueAtTime(0.0001, at(s));
    bloom.gain.exponentialRampToValueAtTime(1, at(s) + 0.06);
    bloom.gain.setTargetAtTime(0.0001, at(s) + 0.5, ring / 3.6);
    lp.connect(bloom);
    route(bloom);
    // [Hz, level, pan] — A2 E3 A3 C4 E4 B4
    const chord: [number, number, number][] = [
      [110, 0.05, 0], [164.81, 0.04, -0.2], [220, 0.03, 0.25],
      [261.63, 0.026, -0.35], [329.63, 0.02, 0.4], [493.88, 0.012, -0.1],
    ];
    for (const [hz, lvl, pan] of chord) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      p.connect(lp);
      for (const cents of [-6, 6]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz;
        o.detune.value = cents;
        const v = c.createGain();
        v.gain.value = lvl;
        o.connect(v).connect(p);
        o.start(at(s));
        o.stop(at(s) + ring + 0.3);
        started.push(o);
      }
    }
  }

  // 5. The title: a bright rising fourth on a bell (E5 -> A5).
  bell(SCORE_CUE.accent, 659.25, 0.07, 1.6, -0.15);
  bell(SCORE_CUE.accent + 0.16, 880, 0.075, 2, 0.15);

  // 6. The light pass: a faint airy shimmer travelling left to right.
  feather(SCORE_CUE.sweep, 1.1, 0.45, 0.028, "highpass", 5200, 9200, -0.8, 0.8);

  return started;
}

function mixer(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 1;
  const limiter = ctx.createDynamicsCompressor(); // safety net, not loudness
  limiter.threshold.value = -6;
  limiter.knee.value = 0;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.16;
  master.connect(limiter).connect(ctx.destination);
  return ctx;
}

/** True when the browser lets us make sound right now (no gesture needed). */
export async function audioUnlocked(): Promise<boolean> {
  const c = mixer();
  if (!c) return false;
  if (c.state === "running") return true;
  try {
    await Promise.race([c.resume(), new Promise((resolve) => setTimeout(resolve, 150))]);
  } catch {
    /* still blocked — a gesture is required */
  }
  // The context may have started during the await, so widen back to the full union.
  return (c.state as AudioContextState) === "running";
}

/** Start the soundtrack from timeline position `offset` (call from a gesture when possible). */
export function startSoundtrack(offset = 0, intensity = 1) {
  stopSoundtrack(0);
  const c = mixer();
  if (!c || !master) return;
  void c.resume();
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setValueAtTime(1, c.currentTime);
  live = scheduleScore(c, master, c.currentTime + 0.03, offset, intensity);
}

/** Fade out and stop whatever the soundtrack is playing. */
export function stopSoundtrack(fade = 0.4) {
  if (!ctx || !master || live.length === 0) return;
  const now = ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.01, fade));
  const stopping = live;
  live = [];
  window.setTimeout(() => {
    for (const node of stopping) {
      try {
        node.stop();
      } catch {
        /* already stopped */
      }
    }
  }, fade * 1000 + 60);
}
