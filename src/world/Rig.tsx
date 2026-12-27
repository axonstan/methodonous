'use client';

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Euler, type PerspectiveCamera, Vector3 } from 'three';
import { cameraPose, mapAspect, panelShift, type SceneView, sheetShift, type View } from './camera';

export interface Controls {
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  y: number;
}

const point = new Vector3();
const turn = new Euler();

/** One camera for every screen: it glides to whatever the address asks for. */
export function Rig({
  view,
  rtl,
  controls,
  still,
}: {
  view: View | SceneView;
  rtl: boolean;
  controls: React.RefObject<Controls>;
  still: boolean;
}) {
  const current = useRef<{ position: Vector3; target: Vector3; x: number; y: number }>(null);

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
      if (view.kind === 'map') {
        x = sheet.x + controls.current.x;
        y = sheet.y + controls.current.y;
      }
    }

    const state = (current.current ??= {
      position: new Vector3(...pose.position),
      target: new Vector3(...pose.target),
      x,
      y,
    });
    const k = still ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 4);
    state.position.lerp(point.set(...pose.position), k);
    state.target.lerp(point.set(...pose.target), k);
    state.x += (x - state.x) * k;
    state.y += (y - state.y) * k;

    camera.position.copy(state.position);
    camera.lookAt(state.target);
    (camera as PerspectiveCamera).setViewOffset(size.width, size.height, state.x, state.y, size.width, size.height);
  });

  return null;
}
