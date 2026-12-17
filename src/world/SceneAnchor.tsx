'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Euler, type Group } from 'three';
import type { Controls } from './Rig';

const turn = new Euler();

/** Keeps a scene where its node is on the turned map. */
export function SceneAnchor({
  point,
  controls,
  children,
}: {
  point: [number, number, number];
  controls: React.RefObject<Controls>;
  children: React.ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame(() => {
    group.current!.position.set(...point).applyEuler(turn.set(controls.current.pitch, controls.current.yaw, 0));
  });
  return <group ref={group}>{children}</group>;
}
