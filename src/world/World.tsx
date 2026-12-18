'use client';

import { Canvas } from '@react-three/fiber';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { direction, type Locale } from '@/config/languages';
import { useDocumentHidden, useMediaQuery, useThemeColors } from './browser';
import { FOV, HOME_CENTER, type SceneView, type View } from './camera';
import { levelOf, placedView } from './data';
import { dragTracker } from './gesture';
import { Graph } from './Graph';
import { Hero, type Turn } from './Hero';
import { MiniMap } from './MiniMap';
import { Rig, type Controls } from './Rig';
import { mapHref } from './route';
import { SceneAnchor } from './SceneAnchor';
import { useScene } from './scene-host';
import { useWorld } from './WorldContext';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function World() {
  const { data, route, view: map, mode, sceneTopic, scene: input, openNode } = useWorld();
  const { scene, update } = useScene(input);
  const locale = useLocale() as Locale;
  const colors = useThemeColors();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hidden = useDocumentHidden();
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLButtonElement>());
  const controls = useRef<Controls>({ yaw: 0, pitch: 0, zoom: 1 });
  const hero = useRef<Turn>({ yaw: 0, pitch: 0 });
  const drag = useRef(dragTracker());
  const dragged = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const { nodes, edges } = useMemo(() => {
    const topics = new Map(data.topics.map((topic) => [topic.slug, topic]));
    const placed = placedView(data, map);
    return { nodes: placed.nodes.map((node) => ({ ...topics.get(node.slug)!, ...node })), edges: placed.edges };
  }, [data, map]);
  const focus = route.kind === 'topic' ? nodes.find((node) => node.slug === route.slug && !node.ghost) : undefined;
  const back = mapHref(locale, route.kind === 'topic' ? levelOf(data, route.slug) : undefined);
  const inside = scene?.controls;
  const view = useMemo<View | SceneView>(() => {
    if (!focus) return { kind: route.kind === 'home' ? 'home' : 'map' };
    if (inside) return { kind: 'scene', point: focus.position, camera: inside.camera };
    return { kind: 'focus', point: focus.position };
  }, [focus, inside, route.kind]);
  // A full screen article covers the world: nothing is drawn under it.
  const covered = route.kind === 'topic' && mode === 'full' && !sceneTopic;
  const onMap = view.kind !== 'home';

  const zoomBy = useCallback(
    (factor: number) => {
      if (inside) {
        inside.zoomBy(factor);
        update({ zoom: inside.zoom });
      } else {
        controls.current.zoom = clamp(controls.current.zoom * factor, 0.5, 2.5);
      }
    },
    [inside, update],
  );

  useEffect(() => {
    const element = root.current!;
    const onWheel = (event: WheelEvent) => {
      // Text panels of a scene scroll as usual.
      if ((event.target as Element).closest('.scene-panel')) return;
      event.preventDefault();
      zoomBy(Math.exp(-event.deltaY * 0.0015));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  return (
    <div
      ref={root}
      className="world"
      data-view={view.kind}
      data-focus={focus?.slug}
      data-map={map}
      data-ready={ready || undefined}
      // Seen before the panels of a scene stop the press: every new press starts clean.
      onPointerDownCapture={() => {
        dragged.current = false;
      }}
      onPointerDown={(event) => {
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        drag.current.start(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        const home = view.kind === 'home';
        if (!pointers.current.has(event.pointerId)) return;
        if (pointers.current.size === 2 && !home) {
          const before = spread();
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          zoomBy(spread() / before);
          dragged.current = true;
          return;
        }
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const step = drag.current.move(event.clientX, event.clientY);
        if (!step) return;
        dragged.current = true;
        // Capture only once it is a drag, otherwise a click would lose its button.
        event.currentTarget.setPointerCapture(event.pointerId);
        if (home) {
          hero.current.yaw += step.dx * 0.008;
          hero.current.pitch += step.dy * 0.008;
          return;
        }
        if (inside) {
          inside.drag(step.dx, step.dy);
          return;
        }
        controls.current.yaw += step.dx * 0.006;
        controls.current.pitch = clamp(controls.current.pitch + step.dy * 0.004, -1.2, 1.2);
      }}
      onPointerUp={(event) => {
        pointers.current.delete(event.pointerId);
        drag.current.end();
        inside?.release();
      }}
      onPointerCancel={(event) => {
        pointers.current.delete(event.pointerId);
        drag.current.end();
      }}
      // Swallows the click that ends a drag; a click from the keyboard has no press (detail 0).
      onClickCapture={(event) => {
        if (dragged.current && event.detail > 0) event.stopPropagation();
      }}
    >
      <Canvas
        aria-hidden="true"
        dpr={[1, 1.75]}
        frameloop={covered || hidden ? 'never' : 'always'}
        camera={{ fov: FOV, near: 0.1, far: 300, position: [HOME_CENTER[0], HOME_CENTER[1], HOME_CENTER[2] + 9] }}
        onCreated={() => setReady(true)}
      >
        {colors.bg && (
          <>
            <fog attach="fog" args={[colors.bg, 60, 140]} />
            <Rig view={view} rtl={direction(locale) === 'rtl'} controls={controls} still={still} />
            <Hero
              colors={colors}
              still={still}
              turn={hero}
              // The graph stands inside the shell. To bring the knot back, comment out the next line.
              graph={<MiniMap data={data} colors={colors} still={still} />}
            />
            <Graph
              topics={data.topics}
              nodes={nodes}
              edges={edges}
              still={still}
              colors={colors}
              controls={controls}
              labels={labels}
              hidden={view.kind === 'scene'}
              onPick={(slug) => !dragged.current && onMap && openNode(slug)}
            />
            {scene?.module && focus && (
              <SceneAnchor point={focus.position} controls={controls}>
                <scene.module.Scene
                  events={scene.input.events}
                  state={scene.state}
                  update={update}
                  controls={scene.controls!}
                  colors={colors}
                  still={still}
                />
              </SceneAnchor>
            )}
          </>
        )}
      </Canvas>
      {/* Pointer targets and captions; keyboard and screen readers use the topic list. */}
      <div className="world-labels" aria-hidden="true">
        {nodes.map((node) => (
          <button
            key={node.slug}
            type="button"
            tabIndex={-1}
            className="world-label"
            data-slug={node.slug}
            data-state={node.state === 'untranslated' ? node.state : node.section ? 'section' : node.state}
            data-section={node.section || undefined}
            data-ghost={node.ghost || undefined}
            ref={(element) => {
              if (element) labels.current.set(node.slug, element);
              else labels.current.delete(node.slug);
            }}
            onClick={() => openNode(node.slug)}
          >
            <bdi>{node.title}</bdi>
            {node.state === 'untranslated' && <span className="tag">RU</span>}
          </button>
        ))}
      </div>
      {scene?.module && (
        <scene.module.Overlay
          events={scene.input.events}
          labels={scene.input.labels}
          mapHref={back}
          state={scene.state}
          update={update}
          controls={scene.controls!}
        />
      )}
      {scene?.failed && (
        <div className="scene-card">
          <p role="alert">{scene.input.labels.failed}</p>
          <Link href={back}>{scene.input.labels.toMap}</Link>
        </div>
      )}
    </div>
  );
}
