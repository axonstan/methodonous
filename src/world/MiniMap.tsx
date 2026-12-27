'use client';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group, Quaternion } from 'three';
import { layoutGraph, MAP_RADIUS } from '@/content/layout';
import type { useThemeColors } from './browser';
import type { MapData } from './data';

// The hero keeps a miniature tree inside its rotating shell.
export function MiniMap({
  data,
  colors,
  still,
  orientation,
}: {
  data: MapData;
  colors: ReturnType<typeof useThemeColors>;
  still: boolean;
  orientation: React.RefObject<Quaternion>;
}) {
  const spin = useRef<Group>(null);
  const { nodes, segments } = useMemo(() => {
    const { nodes, hierarchy } = layoutGraph(data, {
      expanded: data.topics.filter((n) => n.section).map((n) => n.slug),
      mode: '3d',
      step: 3,
    });
    const at = new Map(nodes.map((n) => [n.slug, n.position]));
    return { nodes, segments: new Float32Array(hierarchy.flatMap(([a, b]) => [...at.get(a)!, ...at.get(b)!])) };
  }, [data]);
  useFrame((_, dt) => {
    if (!still) spin.current!.rotation.y += Math.min(dt, 0.05) * 0.12;
    spin.current!.getWorldQuaternion(orientation.current);
  }, -1);
  return (
    <group ref={spin} scale={2.3 / MAP_RADIUS}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[segments, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={colors.edge} />
      </lineSegments>
      {nodes.map((n) => (
        <mesh key={n.slug} position={n.position}>
          <sphereGeometry args={[n.radius, 16, 12]} />
          <meshBasicMaterial color={colors.node} />
        </mesh>
      ))}
    </group>
  );
}
