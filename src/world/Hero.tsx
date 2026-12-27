'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { useThemeColors } from './browser';
import { HOME_CENTER } from './camera';

/** How far the visitor has turned the composition by hand. */
export interface Turn {
  yaw: number;
  pitch: number;
}

export function Hero({
  colors,
  still,
  turn,
  graph,
}: {
  colors: ReturnType<typeof useThemeColors>;
  still: boolean;
  turn: React.RefObject<Turn>;
  /** Stands inside the shell instead of the knot. */
  graph?: React.ReactNode;
}) {
  const hand = useRef<Group>(null);
  const shell = useRef<Mesh>(null);
  const knot = useRef<Mesh>(null);
  useFrame((_, delta) => {
    hand.current!.rotation.set(turn.current.pitch, turn.current.yaw, 0);
    if (still) return;
    const step = Math.min(delta, 0.05);
    if (shell.current) shell.current.rotation.y += step * 0.15;
    if (knot.current) {
      knot.current.rotation.x += step * 0.4;
      knot.current.rotation.y += step * 0.3;
    }
  }, -2);

  return (
    <group position={HOME_CENTER}>
      <group ref={hand}>
        <mesh ref={shell}>
          <icosahedronGeometry args={[2.8, 1]} />
          <meshBasicMaterial color={colors.accent} wireframe transparent opacity={0.4} />
        </mesh>
        {graph ?? (
          <mesh ref={knot}>
            <torusKnotGeometry args={[0.95, 0.26, 160, 24]} />
            <meshBasicMaterial color="#000000" />
            <mesh scale={1.004}>
              <torusKnotGeometry args={[0.95, 0.26, 160, 24]} />
              <meshBasicMaterial color="#ffffff" wireframe />
            </mesh>
          </mesh>
        )}
      </group>
    </group>
  );
}
