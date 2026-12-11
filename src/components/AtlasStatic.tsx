import { Component, useMemo } from "react";
import type { ReactNode } from "react";
import { buildGraph } from "./atlasGraph.ts";
import { capabilities, featuredProjects } from "../data/portfolio.ts";

/* Static atlas fallback + error boundary. No three.js here — safe for the
   main bundle while the WebGL scene lazy-loads separately. */

const AMBER = "#E9A23B";
const PAPER = "#F4F2ED";

/** Static fallback: same map, no WebGL. Used for reduced-motion, errors and Suspense. */
export function AtlasFallback() {
  const { nodes, edges } = useMemo(() => buildGraph(true), []);
  const W = 400;
  const H = 400;
  const project = (x: number, y: number): [number, number] => [
    W / 2 + (x / 8) * (W / 2 - 24),
    H / 2 - (y / 8) * (H / 2 - 24),
  ];
  return (
    <div
      role="img"
      aria-label={`Static map of the backend systems atlas: ${capabilities.length} capabilities linked to ${featuredProjects.length} projects`}
      className="flex h-full w-full items-center justify-center bg-ink-2"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden="true">
        {edges.map(([a, b], i) => {
          const [x1, y1] = project(nodes[a].position[0], nodes[a].position[1]);
          const [x2, y2] = project(nodes[b].position[0], nodes[b].position[1]);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3F3F46" strokeWidth="1.5" />;
        })}
        {nodes.map((n) => {
          const [cx, cy] = project(n.position[0], n.position[1]);
          return (
            <circle
              key={n.id}
              cx={cx}
              cy={cy}
              r={n.kind === "project" ? 7 : 5}
              fill={n.kind === "project" ? AMBER : PAPER}
            />
          );
        })}
      </svg>
    </div>
  );
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  failed: boolean;
}

/** Catches WebGL-unavailable (or any canvas) failures and shows the static map. */
export class AtlasErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}
