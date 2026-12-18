'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { MAP_RADIUS } from '../content/layout';
import type { useThemeColors } from './browser';
import { ALL, type MapData, placedView } from './data';
import { Graph } from './Graph';
import type { Controls } from './Rig';

/** The radius the small copy takes: it has to stay inside the shell of the home composition. */
const SIZE = 2.3;
/** The copy is turned by the group around it, so the graph itself stays still. */
const STILL: React.RefObject<Controls> = { current: { yaw: 0, pitch: 0, zoom: 1 } };
const NO_LABELS: React.RefObject<Map<string, HTMLButtonElement>> = { current: new Map() };
const nothing = () => {};

/**
 * The view of all topics, the same the map shows inside, folded into a small
 * ball. Nothing in it can be pressed: the visitor can only turn it.
 */
export function MiniMap({ data, colors, still }: { data: MapData; colors: ReturnType<typeof useThemeColors>; still: boolean }) {
  const spin = useRef<Group>(null);
  const { nodes, edges } = useMemo(() => {
    const topics = new Map(data.topics.map((topic) => [topic.slug, topic]));
    const placed = placedView(data, ALL);
    return { nodes: placed.nodes.map((node) => ({ ...topics.get(node.slug)!, ...node })), edges: placed.edges };
  }, [data]);

  useFrame((_, delta) => {
    if (!still) spin.current!.rotation.y += Math.min(delta, 0.05) * 0.12;
  });

  return (
    <group ref={spin} scale={SIZE / MAP_RADIUS}>
      <Graph
        topics={data.topics}
        nodes={nodes}
        edges={edges}
        still={still}
        colors={colors}
        controls={STILL}
        labels={NO_LABELS}
        hidden={false}
        onPick={nothing}
      />
    </group>
  );
}
