// Canvas storyboard engine for the cinematic intro. A single
// requestAnimationFrame loop draws a deterministic timeline (seeded PRNG —
// identical shapes on every run): darkness -> layered stars -> a network that
// wires itself node by node -> an agent pipeline firing -> packets converging
// on a core -> a synchronisation pulse -> a dimmed, calm field for the name.
//
// Cue times are the shared contract with the DOM layer (CinematicIntro.tsx)
// and the synthesized score (lib/cinematic-audio.ts).

import { SCORE_CUE } from "../../lib/cinematic-audio.ts";

export type IntroCue = "name" | "title" | "sweep" | "emerge" | "exit" | "done";

/** DOM cue times in seconds, shared with the score. */
export const INTRO_CUE: Record<IntroCue, number> = {
  name: 4.5,
  title: 5.55,
  sweep: 6.3,
  emerge: 7.2,
  exit: 7.45,
  done: 9.3,
};

const SEED = 20260217;

/** Sprite glow colors (r,g,b): white, brand coral, brand amber, signal blue. */
const TINTS = ["255,255,255", "255,92,92", "233,162,59", "88,180,232"];

type Star = {
  x: number;
  y: number;
  z: number;
  r: number;
  tw: number;
  sp: number;
  appear: number;
  tint: number;
};

type MeshNode = {
  x: number;
  y: number;
  z: number;
  label?: string;
  appear: number;
  flash: number;
  active: number;
  px: number;
  py: number;
  d: number;
};

type Link = { a: number; b: number; start: number; bend: number; pipeline: boolean };

type Packet = {
  a: number;
  b: number;
  t0: number;
  dur: number;
  tint: number;
  toCore?: boolean;
  arrive?: () => void;
  link?: Link | null;
};

/** Standard mulberry32 PRNG — small, fast, deterministic. */
function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const appearAlpha = (t: number, start: number, len: number) => easeOut((t - start) / len);

/** Pre-render a radial glow sprite per tint (cheaper than gradient fills per node). */
function glowSprite(rgb: string, size = 64) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.18, `rgba(${rgb},0.55)`);
    grad.addColorStop(0.5, `rgba(${rgb},0.12)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

export class UniverseEngine {
  /** Wall timeline in seconds — drives every cue; pauses with the tab (rAF). */
  t = 0;
  /** Story clock: matches t until the reveal, then slows so the field calms. */
  private st = 0;
  private raf = 0;
  private last = 0;
  private w = 0;
  private h = 0;
  private stars: Star[] = [];
  private nodes: MeshNode[] = [];
  private links: Link[] = [];
  private inbox: Packet[] = [];
  private live: Packet[] = [];
  private spawnAcc = 0;
  private coreBoost = 0;
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  private sprites: HTMLCanvasElement[] = [];
  private fired = new Set<IntroCue>();
  private g: CanvasRenderingContext2D | null;
  private rand = prng(SEED);

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: { mobile: boolean; onCue: (cue: IntroCue) => void },
  ) {
    this.g = canvas.getContext("2d");
    this.sprites = this.g ? TINTS.map((rgb) => glowSprite(rgb)) : [];
    this.resize();
    this.build();
  }

  // ---------- scene construction ----------
  private build() {
    const rnd = this.rand;
    const mobile = this.opts.mobile;
    const area = (this.w * this.h) / (1440 * 900);

    // Stars: three depth layers; every star fades in somewhere in 0.8–2.0 s.
    const layers: [number, number][] = mobile
      ? [[220, 0.15], [90, 0.5], [18, 0.95]]
      : [
          [Math.round(560 * area), 0.15],
          [Math.round(210 * area), 0.5],
          [Math.round(46 * area), 0.95],
        ];
    for (const [count, z] of layers) {
      for (let i = 0; i < count; i++) {
        const zz = z + (rnd() - 0.5) * 0.2;
        this.stars.push({
          x: (rnd() * 2 - 1) * 1.15,
          y: (rnd() * 2 - 1) * 1.15,
          z: zz,
          r: zz < 0.3 ? 0.35 + rnd() * 0.45 : zz < 0.7 ? 0.6 + rnd() * 0.6 : 1 + rnd() * 0.9,
          tw: rnd() * Math.PI * 2,
          sp: 0.5 + rnd() * 1.8,
          appear: 0.8 + Math.pow(rnd(), 1.4) * 1.2,
          // white by default; a few coral, amber or blue
          tint: rnd() < 0.07 ? 1 : rnd() < 0.13 ? 2 : rnd() < 0.2 ? 3 : 0,
        });
      }
    }

    // First light: a few brighter stars that arrive one by one in the first second.
    for (let i = 0; i < (mobile ? 4 : 7); i++) {
      this.stars.push({
        x: (rnd() * 2 - 1) * 0.9,
        y: (rnd() * 2 - 1) * 0.8,
        z: 0.9,
        r: 1.5 + rnd() * 0.8,
        tw: rnd() * 6,
        sp: 0.4 + rnd() * 0.6,
        appear: 0.55 + i * 0.13,
        tint: i === 3 ? 2 : 0,
      });
    }

    // Agent mesh: a labelled pipeline ring around the core plus quiet side nodes.
    const pipeline = mobile
      ? ["research", "retrieve", "rerank", "reason", "tool.call", "execute"]
      : ["research", "search", "retrieve", "rerank", "reason", "tool.call", "execute"];
    const side = mobile
      ? ["memory", "eval"]
      : ["browser", "memory", "planner", "eval", "guardrail", "batch", "summarize"];
    const labels = [...pipeline, ...side];
    const step = mobile ? 0.52 : 0.4;
    const startAng = -Math.PI * 0.86;
    labels.forEach((label, i) => {
      const onRing = i < pipeline.length;
      const ang = onRing
        ? startAng + i * step
        : startAng +
          pipeline.length * step +
          0.3 +
          (i - pipeline.length) * ((Math.PI * 2 - pipeline.length * step - 0.6) / Math.max(1, side.length - 1));
      const rad = 0.62 + rnd() * 0.2;
      this.nodes.push({
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        z: 0.55 + rnd() * 0.4,
        label,
        appear: 99,
        flash: 0,
        active: 0,
        px: 0,
        py: 0,
        d: 1,
      });
    });
    const plain = mobile ? 16 : 40;
    for (let i = 0; i < plain; i++) {
      let x = 0;
      let y = 0;
      do {
        const ang = rnd() * Math.PI * 2;
        const rad = 0.3 + Math.sqrt(rnd()) * 0.95;
        x = Math.cos(ang) * rad;
        y = Math.sin(ang) * rad;
      } while (Math.hypot(x, y) < 0.3);
      this.nodes.push({ x, y, z: 0.2 + rnd() * 0.7, appear: 99, flash: 0, active: 0, px: 0, py: 0, d: 1 });
    }

    // Links: two nearest neighbours each, plus the pipeline chain.
    const seenLink = new Set<string>();
    const addLink = (a: number, b: number, pipelineLink = false) => {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (seenLink.has(key)) return;
      seenLink.add(key);
      this.links.push({ a, b, start: 99, bend: (rnd() - 0.5) * 0.35, pipeline: pipelineLink });
    };
    this.nodes.forEach((n, i) => {
      this.nodes
        .map((o, j) => ({ j, d: Math.hypot(o.x - n.x, o.y - n.y) }))
        .filter((o) => o.j !== i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .forEach(({ j }) => addLink(i, j));
    });
    for (let i = 0; i < pipeline.length - 1; i++) addLink(i, i + 1, true);

    // Reveal order: breadth-first from the nodes nearest the spread-out
    // anchors, so the network grows outward from several seed points.
    const adjacency = this.nodes.map(() => [] as number[]);
    this.links.forEach((l, k) => {
      adjacency[l.a].push(k);
      adjacency[l.b].push(k);
    });
    const anchors: [number, number][] = mobile
      ? [[-0.5, -0.45], [0.5, 0.45], [0.45, -0.5]]
      : [[-0.62, -0.3], [0.6, -0.4], [0.42, 0.55], [-0.45, 0.55]];
    const seeds = anchors.map(([ax, ay]) => {
      let best = 0;
      this.nodes.forEach((n, i) => {
        if (Math.hypot(n.x - ax, n.y - ay) < Math.hypot(this.nodes[best].x - ax, this.nodes[best].y - ay)) {
          best = i;
        }
      });
      return best;
    });
    const order: number[] = [];
    const seenLinkIdx = new Set<number>();
    const seenNode = new Set<number>(seeds);
    const queue = [...seeds];
    while (queue.length) {
      const n = queue.shift()!;
      for (const k of adjacency[n]) {
        if (seenLinkIdx.has(k)) continue;
        seenLinkIdx.add(k);
        order.push(k);
        const other = this.links[k].a === n ? this.links[k].b : this.links[k].a;
        if (!seenNode.has(other)) {
          seenNode.add(other);
          queue.push(other);
        }
      }
    }
    this.links.forEach((_, k) => {
      if (!seenLinkIdx.has(k)) order.push(k);
    });
    seeds.forEach((s, i) => {
      this.nodes[s].appear = 1.3 + i * 0.14;
    });
    const pipelineIndex = (link: Link) =>
      this.links.filter((x) => x.pipeline).indexOf(link);
    order.forEach((k, i) => {
      const link = this.links[k];
      link.start = link.pipeline
        ? 2.35 + pipelineIndex(link) * 0.05
        : 1.5 + (i / order.length) * 1.55 + rnd() * 0.08;
      for (const n of [link.a, link.b]) {
        this.nodes[n].appear = Math.min(this.nodes[n].appear, link.start + (n === link.a ? 0 : 0.4));
      }
    });
    this.nodes.forEach((n) => {
      if (n.label) n.appear = Math.min(n.appear, 2.3);
    });

    // Scripted packets: the pipeline hop chain (synced to the score's mallets),
    // then four convergence waves that feed the core.
    for (let i = 0; i < pipeline.length - 1; i++) {
      const arrive = SCORE_CUE.hops[i];
      this.inbox.push({
        a: i,
        b: i + 1,
        t0: arrive - 0.26,
        dur: 0.26,
        tint: 1,
        arrive: () => {
          this.nodes[i + 1].active = 1;
          this.nodes[i + 1].flash = 0.9;
        },
      });
    }
    this.inbox.push({
      a: 0,
      b: 0,
      t0: SCORE_CUE.hops[0] - 0.3,
      dur: 0.01,
      tint: 1,
      arrive: () => {
        this.nodes[0].active = 1;
        this.nodes[0].flash = 0.9;
      },
    });
    const labelled = labels.map((_, i) => i);
    SCORE_CUE.converge.forEach((arrive, wave) => {
      labelled
        .filter((i) => i % SCORE_CUE.converge.length === wave)
        .forEach((i, k) => {
          this.inbox.push({
            a: i,
            b: -1,
            t0: arrive - 0.5 + k * 0.03,
            dur: 0.5,
            tint: wave === 3 ? 0 : 1,
            toCore: true,
            arrive: () => {
              this.coreBoost = Math.min(1.6, this.coreBoost + 0.35);
            },
          });
        });
    });
    this.inbox.sort((a, b) => a.t0 - b.t0);
  }

  // ---------- lifecycle ----------
  resize = () => {
    const dprCap = this.opts.mobile ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    this.w = this.canvas.clientWidth || window.innerWidth;
    this.h = this.canvas.clientHeight || window.innerHeight;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    if (this.g) this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  setPointer(x: number, y: number) {
    this.pointer.tx = x;
    this.pointer.ty = y;
  }

  start() {
    this.last = 0;
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      if (!this.last) this.last = now;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Jump the storyboard forward (used by "skip"). */
  jump(t: number) {
    this.t = Math.max(this.t, t);
    this.st = Math.max(this.st, Math.min(t, 4.6));
  }

  // ---------- simulation ----------
  private step(dt: number) {
    this.t += dt;
    const slow = this.t < 4.6 ? 1 : Math.max(0.32, 1 - (this.t - 4.6) * 0.75);
    this.st += dt * slow;
    for (const cue of Object.keys(INTRO_CUE) as IntroCue[]) {
      if (!this.fired.has(cue) && this.t >= INTRO_CUE[cue]) {
        this.fired.add(cue);
        this.opts.onCue(cue);
      }
    }
    this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.04;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.04;
    this.coreBoost = Math.max(0, this.coreBoost - dt * 0.9);
    for (const n of this.nodes) {
      n.flash = Math.max(0, n.flash - dt * 1.4);
      n.active = Math.max(0, n.active - dt * 0.35);
    }
    // At the synchronisation pulse, every visible node flashes once.
    if (this.st >= 4.55 && this.st - dt * slow < 4.55) {
      for (const n of this.nodes) n.flash = Math.max(n.flash, 0.85 * n.z);
    }

    while (this.inbox.length && this.inbox[0].t0 <= this.st) {
      const packet = this.inbox.shift()!;
      packet.link = packet.toCore ? null : this.linkBetween(packet.a, packet.b);
      this.live.push(packet);
    }

    // Ambient traffic between revealed nodes: busy while the agents work,
    // sparse after the reveal.
    const rate = (this.st < 2.2 ? 0 : this.st < 4.6 ? 7 : 2.2) * (this.opts.mobile ? 0.5 : 1);
    this.spawnAcc += dt * slow * rate;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      const open = this.links.filter((l) => l.start + 0.45 <= this.st);
      if (!open.length) break;
      const link = open[(this.rand() * open.length) | 0];
      const flip = this.rand() < 0.5;
      const r = this.rand();
      this.live.push({
        a: flip ? link.b : link.a,
        b: flip ? link.a : link.b,
        t0: this.st,
        dur: 0.7 + this.rand() * 0.9,
        tint: r < 0.5 ? 0 : r < 0.78 ? 1 : r < 0.94 ? 3 : 2,
        link,
      });
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const packet = this.live[i];
      if (this.st >= packet.t0 + packet.dur) {
        if (!packet.toCore && packet.b >= 0) {
          this.nodes[packet.b].flash = Math.max(this.nodes[packet.b].flash, 0.45);
        }
        packet.arrive?.();
        this.live.splice(i, 1);
      }
    }
  }

  private linkBetween(a: number, b: number) {
    return this.links.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)) ?? null;
  }

  // ---------- rendering ----------
  private project() {
    const { w, h, pointer, t } = this;
    const push =
      1 +
      0.04 * easeOut(t / 9) +
      (t > INTRO_CUE.exit ? Math.pow(t - INTRO_CUE.exit, 2) * 0.06 : 0);
    const sx = (w / 2) * (this.opts.mobile ? 0.98 : 0.86) * push;
    const sy = (h / 2) * (this.opts.mobile ? 0.62 : 0.8) * push;
    for (const n of this.nodes) {
      const parallax = (n.z - 0.5) * 34;
      n.px = w / 2 + n.x * sx + pointer.x * parallax;
      n.py = h / 2 + n.y * sy + pointer.y * parallax * 0.7;
      n.d = n.z;
    }
    return { push };
  }

  private linkPoint(a: MeshNode, b: MeshNode, bend: number, p: number): [number, number] {
    const mx = (a.px + b.px) / 2;
    const my = (a.py + b.py) / 2;
    const cx = mx + (b.py - a.py) * bend;
    const cy = my - (b.px - a.px) * bend;
    const u = 1 - p;
    return [u * u * a.px + 2 * u * p * cx + p * p * b.px, u * u * a.py + 2 * u * p * cy + p * p * b.py];
  }

  private corePoint(a: MeshNode, p: number): [number, number] {
    const { w, h } = this;
    const cx = w / 2;
    const cy = h / 2;
    const ctrlX = (a.px + cx) / 2 + (cy - a.py) * 0.25;
    const ctrlY = (a.py + cy) / 2 - (cx - a.px) * 0.25;
    const u = 1 - p;
    return [u * u * a.px + 2 * u * p * ctrlX + p * p * cx, u * u * a.py + 2 * u * p * ctrlY + p * p * cy];
  }

  private draw() {
    const g = this.g;
    if (!g) return;
    const { w, h, t, st, pointer } = this;
    const { push } = this.project();
    g.clearRect(0, 0, w, h);
    const netAlpha =
      (t < 4.6 ? 1 : 1 - 0.5 * easeOut((t - 4.6) / 1.4)) *
      (t > INTRO_CUE.exit ? 1 - easeOut((t - INTRO_CUE.exit) / 1.6) : 1);

    // Stars
    for (const s of this.stars) {
      const alpha = appearAlpha(t, s.appear, 0.7);
      if (alpha <= 0) continue;
      const twinkle = 0.55 + 0.45 * Math.sin(s.tw + t * s.sp);
      const a = alpha * twinkle * (0.25 + s.z * 0.75);
      const x = w / 2 + s.x * (w / 2) * push * (0.9 + s.z * 0.15) - t * 2.2 * s.z + pointer.x * s.z * 18;
      const y = h / 2 + s.y * (h / 2) * push * (0.9 + s.z * 0.15) + pointer.y * s.z * 12;
      if (s.r < 0.8) {
        g.globalAlpha = a;
        g.fillStyle = s.tint ? `rgb(${TINTS[s.tint]})` : "#fff";
        g.fillRect(x, y, s.r * 1.6, s.r * 1.6);
      } else {
        const size = s.r * 7;
        g.globalAlpha = a * 0.9;
        g.drawImage(this.sprites[s.tint], x - size / 2, y - size / 2, size, size);
      }
    }
    g.globalAlpha = 1;

    // Links: each draws itself from A toward B along a gentle curve.
    for (const link of this.links) {
      if (st < link.start) continue;
      const p = easeOut((st - link.start) / 0.45);
      const A = this.nodes[link.a];
      const B = this.nodes[link.b];
      const depth = (A.d + B.d) / 2;
      const hot = link.pipeline ? Math.max(this.nodes[link.a].active, this.nodes[link.b].active) : 0;
      g.strokeStyle =
        hot > 0.05
          ? `rgba(255,92,92,${(0.12 + hot * 0.4) * netAlpha})`
          : `rgba(214,222,255,${(0.035 + depth * 0.1 + (link.pipeline ? 0.06 : 0)) * netAlpha})`;
      g.lineWidth = 0.5 + depth * 0.7 + (link.pipeline ? 0.3 : 0);
      g.beginPath();
      const segments = 14;
      for (let k = 0; k <= segments; k++) {
        const [x, y] = this.linkPoint(A, B, link.bend, (k / segments) * p);
        if (k) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }

    // Core: a point of light inside faint concentric rings.
    const coreAlpha =
      appearAlpha(st, 3.5, 1) * (t > 4.9 ? 1 - 0.45 * easeOut((t - 4.9) / 1.2) : 1) * netAlpha;
    if (coreAlpha > 0) {
      const cx = w / 2;
      const cy = h / 2;
      const k = this.opts.mobile ? 0.7 : 1;
      const glow = (60 + this.coreBoost * 50) * k;
      g.globalAlpha = coreAlpha * (0.55 + this.coreBoost * 0.3);
      g.drawImage(this.sprites[0], cx - glow, cy - glow, glow * 2, glow * 2);
      g.globalAlpha = coreAlpha * 0.22;
      g.drawImage(this.sprites[1], cx - glow * 1.3, cy - glow * 1.3, glow * 2.6, glow * 2.6);
      g.globalAlpha = 1;
      [16, 30, 52, 84].forEach((r, i) => {
        g.strokeStyle = `rgba(255,255,255,${(0.1 - i * 0.018) * coreAlpha})`;
        g.lineWidth = 0.6;
        g.beginPath();
        g.arc(cx, cy, r * k * (1 + this.coreBoost * 0.04), 0, Math.PI * 2);
        g.stroke();
      });
      g.save();
      g.setLineDash([1.5, 9]);
      g.lineDashOffset = -st * 14;
      g.strokeStyle = `rgba(233,162,59,${0.24 * coreAlpha})`; // amber dashed orbit
      g.beginPath();
      g.arc(cx, cy, 118 * k, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Synchronisation pulse: one soft ring travelling outward.
    if (st >= 4.55 && st < 6.4) {
      const p = (st - 4.55) / 1.85;
      g.strokeStyle = `rgba(255,255,255,${0.22 * (1 - p) * netAlpha})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(w / 2, h / 2, p * w * 0.62, p * h * 0.62, 0, 0, Math.PI * 2);
      g.stroke();
    }

    // Packets: glowing heads with short trails.
    for (const packet of this.live) {
      const p = clamp01((st - packet.t0) / packet.dur);
      if (packet.dur < 0.02) continue;
      const A = this.nodes[packet.a];
      const B = packet.toCore ? A : this.nodes[packet.b];
      const point = (q: number): [number, number] =>
        packet.toCore
          ? this.corePoint(A, q)
          : packet.link
            ? packet.link.a === packet.a
              ? this.linkPoint(A, B, packet.link.bend, q)
              : this.linkPoint(B, A, packet.link.bend, 1 - q)
            : [A.px + (B.px - A.px) * q, A.py + (B.py - A.py) * q];
      const [x, y] = point(p);
      const [tx, ty] = point(Math.max(0, p - 0.16));
      const tint = TINTS[packet.tint];
      const depth = A.d;
      g.strokeStyle = `rgba(${tint},${(0.25 + depth * 0.45) * netAlpha})`;
      g.lineWidth = 1 + depth;
      g.beginPath();
      g.moveTo(tx, ty);
      g.lineTo(x, y);
      g.stroke();
      const size = 10 + depth * 10;
      g.globalAlpha = (0.6 + depth * 0.4) * netAlpha;
      g.drawImage(this.sprites[packet.tint], x - size / 2, y - size / 2, size, size);
      g.globalAlpha = 1;
    }

    // Agent nodes and labels
    g.font = `${this.opts.mobile ? 9 : 11}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    g.textBaseline = "middle";
    for (const n of this.nodes) {
      const alpha = appearAlpha(st, n.appear, 0.5) * netAlpha;
      if (alpha <= 0) continue;
      const birth = 1 - easeOut((st - n.appear) / 0.5);
      const r = (n.label ? 2.2 : 1.2) + n.d * 1.4 + n.flash * 2.5 + birth * 2;
      const halo = r * (n.label ? 7 : 5) + n.flash * 18;
      g.globalAlpha = alpha * (0.35 + n.flash * 0.6 + n.active * 0.4);
      g.drawImage(
        this.sprites[n.active > 0.2 || n.flash > 0.5 ? 1 : 0],
        n.px - halo / 2,
        n.py - halo / 2,
        halo,
        halo,
      );
      g.globalAlpha = alpha;
      g.fillStyle = n.active > 0.2 ? "#ffd8cc" : "#f2f4fb";
      g.beginPath();
      g.arc(n.px, n.py, r * 0.55, 0, Math.PI * 2);
      g.fill();
      if (n.label) {
        g.globalAlpha = alpha * (0.32 + n.active * 0.65 + n.flash * 0.25);
        g.fillStyle = n.active > 0.2 ? "#ffb9a8" : "#d9def0";
        const left = n.px < w / 2;
        g.textAlign = left ? "right" : "left";
        g.fillText(n.label, n.px + (left ? -12 : 12), n.py);
      }
    }
    g.globalAlpha = 1;
    g.textAlign = "left";
  }
}
