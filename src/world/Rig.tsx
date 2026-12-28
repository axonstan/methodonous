'use client';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Euler, type Group, type PerspectiveCamera, type Points, type Quaternion, Vector3 } from 'three';
import { cameraPose, homeDistance, mapAspect, panelShift, type SceneView, sheetShift, type View } from './camera';

export interface Controls {
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  y: number;
}

const point = new Vector3();
const turn = new Euler();

// Keep the original scattering across visits and changes of view.
function dust() {
  let seed = 11;
  const positions = new Float32Array(900 * 3);
  for (let i = 0; i < positions.length; i++) {
    seed = (seed * 16807) % 2147483647;
    positions[i] = (seed / 2147483647 - 0.5) * 26;
  }
  return positions;
}

/** One camera for every screen: it glides to whatever the address asks for. */
export function Rig({
  view,
  rtl,
  controls,
  still,
  color,
  orientation,
}: {
  view: View | SceneView;
  rtl: boolean;
  controls: React.RefObject<Controls>;
  still: boolean;
  color: string;
  orientation: React.RefObject<Quaternion>;
}) {
  const current = useRef<{ position: Vector3; target: Vector3; x: number; y: number; cloudDistance: number }>(null);
  const cloud = useRef<Group>(null);
  const dustPoints = useRef<Points>(null);
  const positions = useMemo(() => dust(), []);

  useFrame(({ camera, size }, delta) => {
    const { yaw, pitch, zoom } = controls.current;
    // Nodes have turned together with the map.
    const turned = (source: [number, number, number]): [number, number, number] => {
      point.set(...source).applyEuler(turn.set(pitch, yaw, 0));
      return [point.x, point.y, point.z];
    };
    const sheet = sheetShift(size, rtl);
    let pose: { position: [number, number, number]; target: [number, number, number] };
    let x = 0;
    let y = 0;
    if (view.kind === 'scene') {
      // What the card leaves free on the side or at the bottom.
      const aspect = (size.width - 2 * Math.abs(sheet.x)) / (size.height - 2 * sheet.y);
      const stand = view.camera(aspect);
      const [cx, cy, cz] = turned(view.point);
      pose = { target: [cx + stand.x, cy + stand.y, cz], position: [cx + stand.x, cy + stand.y, cz + stand.distance] };
      ({ x, y } = sheet);
    } else {
      const goal: View = view.kind === 'focus' ? { kind: 'focus', point: turned(view.point) } : view;
      const aspect = view.kind === 'map' ? mapAspect(size) : size.width / size.height;
      // The home text sits under the picture: the picture takes what is left above it.
      const reserve = view.kind === 'home' ? (document.querySelector('.home') as HTMLElement | null)?.offsetHeight ?? 0 : 0;
      pose = cameraPose(goal, {
        aspect,
        zoom: view.kind === 'home' ? 1 : zoom,
        free: Math.max(0.3, 1 - reserve / size.height),
      });
      if (view.kind === 'home') y = Math.round(reserve / 2);
      // Keep the picture in the middle of what the panel or the topic list leaves free.
      if (view.kind === 'focus') x = panelShift(size.width, rtl);
      if (view.kind === 'map') ({ x, y } = sheet);
    }

    // Move through the dust more slowly than the graph to preserve depth.
    const dustZoom = view.kind === 'map' || view.kind === 'focus' ? zoom : 1;
    const cloudDistance =
      view.kind === 'home' ? pose.position[2] - pose.target[2] : homeDistance(size.width / size.height) / Math.sqrt(dustZoom);
    const state = (current.current ??= {
      position: new Vector3(...pose.position),
      target: new Vector3(...pose.target),
      x,
      y,
      cloudDistance,
    });
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 4);
    state.position.lerp(point.set(...pose.position), k);
    state.target.lerp(point.set(...pose.target), k);
    state.x += (x - state.x) * k;
    state.y += (y - state.y) * k;

    camera.position.copy(state.position);
    camera.lookAt(state.target);
    // The graph pans directly under the pointer. Only the camera flight is eased.
    const pan = view.kind === 'map' ? controls.current : undefined;
    (camera as PerspectiveCamera).setViewOffset(
      size.width, size.height, state.x + (pan?.x ?? 0), state.y + (pan?.y ?? 0), size.width, size.height,
    );

    state.cloudDistance += (cloudDistance - state.cloudDistance) * k;
    const group = cloud.current!;
    group.position.copy(camera.position);
    group.position.z -= state.cloudDistance;
    group.quaternion.copy(orientation.current);
    if (!still && view.kind === 'map') dustPoints.current!.rotation.y -= Math.min(delta, 0.05) * 0.02;
  });

  return (
    <group ref={cloud} visible={view.kind !== 'scene'}>
      <points ref={dustPoints}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color={color} size={0.05} fog={false} />
      </points>
    </group>
  );
}
