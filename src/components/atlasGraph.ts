import { capabilities, featuredProjects } from "../data/portfolio.ts";

/* Shared atlas graph data. Pure data module — no components, no three.js,
   so it can ship in the main bundle while the WebGL scene lazy-loads. */

export interface AtlasNodeDatum {
  id: string;
  label: string;
  kind: "project" | "capability";
  slug?: string;
  position: [number, number, number];
}

export function buildGraph(simple: boolean): {
  nodes: AtlasNodeDatum[];
  edges: [number, number][];
} {
  const nodes: AtlasNodeDatum[] = [];
  const edges: [number, number][] = [];
  const rad = (d: number) => (d * Math.PI) / 180;

  const projIndex = new Map<string, number>();
  const projCount = Math.max(1, featuredProjects.length);
  featuredProjects.forEach((p, i) => {
    const angle = 45 + (360 / projCount) * i;
    const r = simple ? 3.4 : 3.8;
    projIndex.set(p.slug, nodes.length);
    nodes.push({
      id: `project-${p.slug}`,
      label: p.title,
      kind: "project",
      slug: p.slug,
      position: [Math.cos(rad(angle)) * r, Math.sin(rad(angle)) * r, 0.5],
    });
  });

  if (featuredProjects.length >= 2) {
    for (let i = 0; i < featuredProjects.length; i++) {
      const a = projIndex.get(featuredProjects[i].slug) ?? 0;
      const b = projIndex.get(featuredProjects[(i + 1) % featuredProjects.length].slug) ?? 0;
      if (a !== b) edges.push([a, b]);
    }
  }

  const capAngles = [-140, -70, 0, 70, 140];
  capabilities.forEach((cap, i) => {
    const a = rad(capAngles[i % capAngles.length]);
    const r = simple ? 5.4 : 6.2;
    const idx = nodes.length;
    nodes.push({
      id: `cap-${cap.id}`,
      label: cap.name,
      kind: "capability",
      position: [Math.cos(a) * r, Math.sin(a) * r, -3.5],
    });
    for (const p of cap.projects) {
      const pi = projIndex.get(p.slug);
      if (pi !== undefined) edges.push([idx, pi]);
    }
  });

  return { nodes, edges };
}
