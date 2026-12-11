import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { buildGraph } from "./atlasGraph.ts";
import type { AtlasNodeDatum } from "./atlasGraph.ts";

/* AI Systems Atlas — genuine WebGL centerpiece (React Three Fiber + three).
   This module is lazy-loaded so three.js never blocks first paint.
   Capability nodes (outer ring) link to the featured projects they power
   (inner ring); cyan packets travel the links. Hover a node to identify it,
   click a project node to jump to its case study. */

export interface AtlasHover {
  label: string;
  kind: "project" | "capability";
  slug?: string;
}

const AMBER = "#E9A23B";
const PAPER = "#F4F2ED";
const CYAN = "#67E8F9";
const EDGE = "#3F3F46";

function AtlasNode({
  datum,
  hovered,
  onHover,
  onSelect,
}: {
  datum: AtlasNodeDatum;
  hovered: boolean;
  onHover: (h: AtlasHover | null) => void;
  onSelect: (slug: string) => void;
}) {
  const size = datum.kind === "project" ? 0.3 : 0.22;
  const color = hovered ? CYAN : datum.kind === "project" ? AMBER : PAPER;

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = datum.slug ? "pointer" : "default";
    onHover({ label: datum.label, kind: datum.kind, slug: datum.slug });
  };
  const handleOut = () => {
    document.body.style.cursor = "";
    onHover(null);
  };
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (datum.slug) onSelect(datum.slug);
  };

  return (
    <mesh
      position={datum.position}
      scale={hovered ? 1.7 : 1}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <sphereGeometry args={[size, 20, 20]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

function EdgeLines({ nodes, edges }: { nodes: AtlasNodeDatum[]; edges: [number, number][] }) {
  const positions = useMemo(() => {
    const arr = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], i) => {
      const pa = nodes[a].position;
      const pb = nodes[b].position;
      arr.set([pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]], i * 6);
    });
    return arr;
  }, [nodes, edges]);

  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={EDGE} transparent opacity={0.85} />
    </lineSegments>
  );
}

function Signals({ nodes, edges }: { nodes: AtlasNodeDatum[]; edges: [number, number][] }) {
  const group = useRef<THREE.Group>(null);
  const lanes = useMemo(() => {
    // Packets travel capability→project links (the longer, meaningful edges).
    const long = edges.filter(([a, b]) => nodes[a].kind !== nodes[b].kind).slice(0, 8);
    return long.map(([a, b], i) => ({
      a: new THREE.Vector3(...nodes[a].position),
      b: new THREE.Vector3(...nodes[b].position),
      t: (i / Math.max(1, long.length)) % 1,
      speed: 0.12 + (i % 3) * 0.04,
    }));
  }, [nodes, edges]);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    for (let i = 0; i < g.children.length; i++) {
      const lane = lanes[i];
      if (!lane) continue;
      lane.t = (lane.t + delta * lane.speed) % 1;
      const ping = lane.t < 0.5 ? lane.t * 2 : 2 - lane.t * 2;
      tmp.lerpVectors(lane.a, lane.b, ping);
      g.children[i].position.copy(tmp);
    }
  });

  return (
    <group ref={group}>
      {lanes.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color={CYAN} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Rig({ interactive }: { interactive: boolean }) {
  const { camera, pointer } = useThree();
  useFrame((_, delta) => {
    if (!interactive) return;
    const k = Math.min(1, delta * 2.5);
    camera.position.x += (pointer.x * 1.4 - camera.position.x) * k;
    camera.position.y += (0.5 + pointer.y * 0.9 - camera.position.y) * k;
    camera.lookAt(0, 0, -1);
  });
  return null;
}

function Drift({ children, rotate }: { children: ReactNode; rotate: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (rotate && group.current) group.current.rotation.y += delta * 0.05;
  });
  return <group ref={group}>{children}</group>;
}

export interface AtlasCanvasProps {
  onHover: (h: AtlasHover | null) => void;
  onSelect: (slug: string) => void;
  interactive: boolean;
  simple: boolean;
}

/** Lazy-loaded WebGL atlas. Render only when the hero is on screen. */
export default function AtlasCanvas({ onHover, onSelect, interactive, simple }: AtlasCanvasProps) {
  const { nodes, edges } = useMemo(() => buildGraph(simple), [simple]);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const handleHover = (h: AtlasHover | null) => {
    setHoverId(h ? `${h.kind}-${h.label}` : null);
    onHover(h);
  };

  return (
    <Canvas
      camera={{ position: [0, 0.5, 14], fov: 48 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <fog attach="fog" args={["#0a0a0b", 16, 30]} />
      <Rig interactive={interactive} />
      <Drift rotate={interactive}>
        <EdgeLines nodes={nodes} edges={edges} />
        {nodes.map((n) => (
          <AtlasNode
            key={n.id}
            datum={n}
            hovered={hoverId === `${n.kind}-${n.label}`}
            onHover={handleHover}
            onSelect={onSelect}
          />
        ))}
        {interactive && <Signals nodes={nodes} edges={edges} />}
      </Drift>
    </Canvas>
  );
}
