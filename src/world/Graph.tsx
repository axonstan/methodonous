'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import { CylinderGeometry, type Group, type Mesh, Vector3 } from 'three';
import type { Position } from '../content/layout';
import type { WeightedEdge } from '../content/views';
import { FOV } from './camera';
import type { MapTopic } from './data';
import { CLICK_SLOP } from './gesture';
import type { Controls } from './Rig';
import type { useThemeColors } from './browser';

type Colors = ReturnType<typeof useThemeColors>;

/** A node of the view on screen. */
export type DrawnNode = MapTopic & { ghost: boolean; position: Position };

const RADIUS = { article: 0.45, scene: 0.65, untranslated: 0.35, section: 0.65, ghost: 0.35 } as const;
/** The frame around a section, as a multiple of its ball. */
const SHELL = 1.6;

function Node({ node, colors, onPick }: { node: DrawnNode; colors: Colors; onPick: (slug: string) => void }) {
  const off = node.ghost || node.state === 'untranslated';
  const kind = node.ghost ? 'ghost' : node.section ? 'section' : node.state;
  const color = off ? colors.nodeOff : node.state === 'scene' ? colors.nodeScene : colors.node;
  const radius = RADIUS[kind];
  return (
    <>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          if (event.delta <= CLICK_SLOP) onPick(node.slug);
        }}
      >
        <sphereGeometry args={[radius, 32, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {!off && (
        <mesh>
          <sphereGeometry args={[radius * 1.7, 24, 12]} />
          <meshBasicMaterial color={color} transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}
      {node.section && (
        <mesh>
          <icosahedronGeometry args={[radius * SHELL, 0]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.4} depthWrite={false} />
        </mesh>
      )}
      {kind === 'scene' && (
        <mesh rotation={[1.2, 0.3, 0]}>
          <torusGeometry args={[radius * 2.1, 0.035, 8, 64]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
    </>
  );
}

const projected = new Vector3();
const goal = new Vector3();
const along = new Vector3();
const UP = new Vector3(0, 1, 0);
/** A rod of unit length and radius, stretched into every line of the map. */
const ROD = new CylinderGeometry(1, 1, 1, 6, 1, true);
const thickness = (weight: number) => 0.022 + 0.028 * (Math.min(weight, 6) - 1);

/** Where a node is drawn right now and how much of it has appeared. */
interface Place {
  at: Vector3;
  size: number;
}

export function Graph({
  topics,
  nodes,
  edges,
  still,
  colors,
  controls,
  labels,
  hidden,
  onPick,
}: {
  topics: MapTopic[];
  nodes: DrawnNode[];
  edges: WeightedEdge[];
  still: boolean;
  colors: Colors;
  controls: React.RefObject<Controls>;
  labels: React.RefObject<Map<string, HTMLButtonElement>>;
  hidden: boolean;
  onPick: (slug: string) => void;
}) {
  const group = useRef<Group>(null);
  const places = useRef(new Map<string, Place>());
  const bodies = useRef(new Map<string, Group>());
  const rods = useRef(new Map<string, Mesh>());
  const parents = useMemo(() => new Map(topics.map((topic) => [topic.slug, topic.parent])), [topics]);

  // Nodes of the previous view stay while they fold away.
  const [last, setLast] = useState(nodes);
  const [leaving, setLeaving] = useState<DrawnNode[]>([]);
  if (last !== nodes) {
    const kept = new Set(nodes.map((node) => node.slug));
    const gone = new Map([...leaving, ...last].map((node) => [node.slug, node]));
    setLast(nodes);
    setLeaving(still ? [] : [...gone.values()].filter((node) => !kept.has(node.slug)));
  }

  useFrame(({ camera, size }, delta) => {
    const map = group.current!;
    map.rotation.set(controls.current.pitch, controls.current.yaw, 0);
    map.updateMatrixWorld();
    camera.updateMatrixWorld();

    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 6);
    const first = places.current.size === 0;
    /** The nearest section around a topic that is among these. */
    const around = <T,>(slug: string, found: (slug: string) => T | undefined) => {
      for (let at = parents.get(slug); at !== undefined; at = parents.get(at)) {
        const value = found(at);
        if (value) return value;
      }
    };

    for (const node of nodes) {
      let place = places.current.get(node.slug);
      if (!place) {
        // A node grows out of its section when that one was on screen.
        const from = around(node.slug, (slug) => places.current.get(slug));
        place = { at: from ? from.at.clone() : new Vector3(...node.position), size: first || still ? 1 : 0 };
        places.current.set(node.slug, place);
      }
      place.at.lerp(goal.set(...node.position), k);
      place.size += (1 - place.size) * k;
    }

    let folded = true;
    for (const node of leaving) {
      const place = places.current.get(node.slug);
      if (!place) continue;
      const into = around(node.slug, (slug) => nodes.find((other) => other.slug === slug));
      if (into) place.at.lerp(goal.set(...into.position), k);
      place.size -= place.size * k;
      if (place.size > 0.02) folded = false;
    }
    if (leaving.length && folded) setLeaving([]);

    for (const [slug, body] of bodies.current) {
      const place = places.current.get(slug);
      if (!place) continue;
      body.position.copy(place.at);
      body.scale.setScalar(Math.max(place.size, 0.001));
    }

    for (const [a, b, weight] of edges) {
      const rod = rods.current.get(`${a} ${b}`);
      const from = places.current.get(a);
      const to = places.current.get(b);
      if (!rod || !from || !to) continue;
      along.subVectors(to.at, from.at);
      const length = along.length();
      rod.position.addVectors(from.at, to.at).multiplyScalar(0.5);
      rod.quaternion.setFromUnitVectors(UP, along.normalize());
      const radius = thickness(weight) * Math.min(from.size, to.size);
      rod.scale.set(radius, length, radius);
    }

    for (const node of nodes) {
      const label = labels.current.get(node.slug);
      const place = places.current.get(node.slug)!;
      if (!label) continue;
      projected.copy(place.at).applyMatrix4(map.matrixWorld);
      // The caption of a section starts under its frame, however large that is on this screen.
      const pixels = size.height / (2 * Math.tan((FOV * Math.PI) / 360) * camera.position.distanceTo(projected));
      const radius = node.ghost ? RADIUS.ghost : RADIUS.section;
      const below = node.section ? `${Math.round(radius * SHELL * pixels)}px` : '0.9rem';
      projected.project(camera);
      let x = ((projected.x + 1) / 2) * size.width;
      // The caption of a node near the edge stays on the screen as a whole.
      const half = label.offsetWidth / 2 + 4;
      if (x > 0 && x < size.width) x = Math.min(size.width - half, Math.max(half, x));
      const y = ((1 - projected.y) / 2) * size.height;
      label.style.visibility = projected.z < 1 ? '' : 'hidden';
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${below})`;
    }

    for (const slug of places.current.keys()) {
      if (!nodes.some((node) => node.slug === slug) && !leaving.some((node) => node.slug === slug)) {
        places.current.delete(slug);
      }
    }
  });

  const ghosts = new Set(nodes.filter((node) => node.ghost).map((node) => node.slug));

  return (
    <group ref={group} visible={!hidden}>
      {edges.map(([a, b]) => (
        <mesh
          key={`${a} ${b}`}
          geometry={ROD}
          scale={0}
          ref={(mesh) => {
            if (mesh) rods.current.set(`${a} ${b}`, mesh);
            else rods.current.delete(`${a} ${b}`);
          }}
        >
          <meshBasicMaterial color={ghosts.has(a) || ghosts.has(b) ? colors.nodeOff : colors.edge} />
        </mesh>
      ))}
      {[...nodes, ...leaving].map((node) => (
        <group
          key={node.slug}
          ref={(body) => {
            if (body) bodies.current.set(node.slug, body);
            else bodies.current.delete(node.slug);
          }}
        >
          <Node node={node} colors={colors} onPick={onPick} />
        </group>
      ))}
    </group>
  );
}
