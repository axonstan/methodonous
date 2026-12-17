'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, type Group, Vector3 } from 'three';
import type { MapData, MapNode } from './data';
import { CLICK_SLOP } from './gesture';
import type { Controls } from './Rig';
import type { useThemeColors } from './browser';

type Colors = ReturnType<typeof useThemeColors>;

const RADIUS = { article: 0.45, scene: 0.65, untranslated: 0.35 } as const;

function Node({ node, colors, onPick }: { node: MapNode; colors: Colors; onPick: (slug: string) => void }) {
  const color = { article: colors.node, scene: colors.nodeScene, untranslated: colors.nodeOff }[node.state];
  const radius = RADIUS[node.state];
  return (
    <group position={node.position}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          if (event.delta <= CLICK_SLOP) onPick(node.slug);
        }}
      >
        <sphereGeometry args={[radius, 32, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {node.state !== 'untranslated' && (
        <mesh>
          <sphereGeometry args={[radius * 1.7, 24, 12]} />
          <meshBasicMaterial color={color} transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}
      {node.state === 'scene' && (
        <mesh rotation={[1.2, 0.3, 0]}>
          <torusGeometry args={[radius * 2.1, 0.035, 8, 64]} />
          <meshBasicMaterial color={color} />
        </mesh>
      )}
    </group>
  );
}

const projected = new Vector3();

export function Graph({
  data,
  colors,
  controls,
  labels,
  hidden,
  onPick,
}: {
  data: MapData;
  colors: Colors;
  controls: React.RefObject<Controls>;
  labels: React.RefObject<Map<string, HTMLButtonElement>>;
  hidden: boolean;
  onPick: (slug: string) => void;
}) {
  const group = useRef<Group>(null);

  const edges = useMemo(() => {
    const at = new Map(data.nodes.map((node) => [node.slug, node.position]));
    const points = new Float32Array(data.edges.flatMap(([a, b]) => [...at.get(a)!, ...at.get(b)!]));
    return new BufferGeometry().setAttribute('position', new BufferAttribute(points, 3));
  }, [data]);

  useFrame(({ camera, size }) => {
    const map = group.current!;
    map.rotation.set(controls.current.pitch, controls.current.yaw, 0);
    map.updateMatrixWorld();
    camera.updateMatrixWorld();
    for (const node of data.nodes) {
      const label = labels.current.get(node.slug);
      if (!label) continue;
      projected.set(...node.position).applyMatrix4(map.matrixWorld).project(camera);
      let x = ((projected.x + 1) / 2) * size.width;
      // The caption of a node near the edge stays on the screen as a whole.
      const half = label.offsetWidth / 2 + 4;
      if (x > 0 && x < size.width) x = Math.min(size.width - half, Math.max(half, x));
      const y = ((1 - projected.y) / 2) * size.height;
      label.style.visibility = projected.z < 1 ? '' : 'hidden';
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0.9rem)`;
    }
  });

  return (
    <group ref={group} visible={!hidden}>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={colors.edge} />
      </lineSegments>
      {data.nodes.map((node) => (
        <Node key={node.slug} node={node} colors={colors} onPick={onPick} />
      ))}
    </group>
  );
}
