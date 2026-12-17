'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackSide, CanvasTexture, type Group, SRGBColorSpace, Vector3 } from 'three';
import type { useThemeColors } from '@/world/browser';
import type { SceneEvent } from '../types';
import { FLAT, type GlobeControls, RADIUS } from './controls';
import { onSphere } from './geo';
import { flatLines, loadWorld, paintLand, sphereLines, type WorldData } from './map-data';
import type { State } from './state';

const marker = new Vector3();
const normal = new Vector3();
const toCamera = new Vector3();

export function Globe({
  events,
  state,
  update,
  controls,
  colors,
  still,
}: {
  events: SceneEvent[];
  state: State;
  update: (change: Partial<State>) => void;
  controls: GlobeControls;
  colors: ReturnType<typeof useThemeColors>;
  still: boolean;
}) {
  const [world, setWorld] = useState<WorldData>();
  const root = useRef<Group>(null);
  const globe = useRef<Group>(null);
  const flat = useRef<Group>(null);
  const aimed = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    loadWorld(request.signal).then(
      (data) => {
        setWorld(data);
        update({ status: 'ready' });
      },
      () => !request.signal.aborted && update({ status: 'failed' }),
    );
    return () => request.abort();
  }, [update]);

  // The chosen event comes to the front; the first one is there from the start.
  const chosen = events[state.selected];
  useEffect(() => {
    controls.show(state.flat);
    controls.aim(chosen.lat, chosen.lon);
    if (!aimed.current) controls.step(1, true);
    aimed.current = true;
  }, [controls, chosen, state.flat]);

  const geometry = useMemo(
    () =>
      world && {
        coast: sphereLines(world.coast, 1.002),
        borders: sphereLines(world.borders, 1.002),
        flatCoast: flatLines(world.coast, 0.01),
        flatBorders: flatLines(world.borders, 0.01),
      },
    [world],
  );

  const texture = useMemo(() => {
    if (!world) return;
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 2048;
    paintLand(canvas, world.polygons, colors.sea, colors.land);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, [world, colors.sea, colors.land]);

  // Leaving the scene, or repainting it, frees what was built by hand.
  useEffect(() => () => texture?.dispose(), [texture]);
  useEffect(() => () => Object.values(geometry ?? {}).forEach((item) => item.dispose()), [geometry]);

  useFrame(({ camera, size }, delta) => {
    controls.step(Math.min(delta, 0.1), still);
    const sphere = globe.current;
    if (!sphere) return;
    sphere.rotation.set(controls.pitch, controls.yaw, 0);
    // The globe grows out of the node the camera has flown into.
    const scale = still ? 1 : Math.min(1, root.current!.scale.x + delta * 1.8);
    root.current!.scale.setScalar(scale);
    root.current!.updateMatrixWorld(true);
    camera.updateMatrixWorld();

    events.forEach((event, index) => {
      const button = controls.markers.get(index);
      if (!button) return;
      let visible = true;
      if (controls.flat) {
        marker.set((event.lon / 180) * (FLAT.width / 2), (event.lat / 90) * (FLAT.height / 2), 0.02);
        marker.applyMatrix4(flat.current!.matrixWorld);
      } else {
        marker.set(...onSphere(event.lat, event.lon, RADIUS * 1.01)).applyMatrix4(sphere.matrixWorld);
        sphere.getWorldPosition(normal);
        normal.subVectors(marker, normal).normalize();
        visible = normal.dot(toCamera.subVectors(camera.position, marker).normalize()) > 0.1;
      }
      marker.project(camera);
      button.style.visibility = visible ? '' : 'hidden';
      button.style.transform = `translate(${((marker.x + 1) / 2) * size.width}px, ${((1 - marker.y) / 2) * size.height}px) translate(-50%, -50%)`;
    });
  });

  if (!geometry || !texture) return null;
  return (
    <group ref={root} scale={still ? 1 : 0.15}>
      <group ref={globe} visible={!state.flat}>
        <mesh>
          <sphereGeometry args={[RADIUS, 96, 64]} />
          <meshBasicMaterial map={texture} />
        </mesh>
        <lineSegments geometry={geometry.coast}>
          <lineBasicMaterial color={colors.coast} />
        </lineSegments>
        <lineSegments geometry={geometry.borders} visible={state.borders}>
          <lineBasicMaterial color={colors.frontier} />
        </lineSegments>
      </group>
      {!state.flat && (
        <mesh>
          <sphereGeometry args={[RADIUS * 1.06, 64, 32]} />
          <meshBasicMaterial color={colors.accent} transparent opacity={0.14} side={BackSide} depthWrite={false} />
        </mesh>
      )}
      <group ref={flat} visible={state.flat}>
        <mesh>
          <planeGeometry args={[FLAT.width, FLAT.height]} />
          <meshBasicMaterial map={texture} />
        </mesh>
        <lineSegments geometry={geometry.flatCoast}>
          <lineBasicMaterial color={colors.coast} />
        </lineSegments>
        <lineSegments geometry={geometry.flatBorders} visible={state.borders}>
          <lineBasicMaterial color={colors.frontier} />
        </lineSegments>
      </group>
    </group>
  );
}
