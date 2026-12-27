'use client';

import { Canvas } from '@react-three/fiber';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { direction, type Locale } from '@/config/languages';
import { useDocumentHidden, useMediaQuery, useThemeColors } from './browser';
import { FOV, HOME_CENTER, type SceneView, type View } from './camera';
import { layoutGraph } from '@/content/layout';
import { dragTracker } from './gesture';
import { MapBar } from '@/components/MapBar';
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
  const {
    data,
    route,
    view: map,
    mode,
    sceneTopic,
    scene: input,
    changeMap,
    openNode,
    openTopic,
    query,
    last,
    overview,
    setOverview,
  } = useWorld();
  const { scene, update } = useScene(input);
  const locale = useLocale() as Locale;
  const t = useTranslations('map');
  const colors = useThemeColors();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hidden = useDocumentHidden();
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLButtonElement>());
  const canvas = useRef<HTMLCanvasElement>(null);
  const hover = useRef<string | undefined>(undefined);
  const flat = useRef<Controls>({ yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 });
  const deep = useRef<Controls>({ yaw: 0.35, pitch: 0.85, zoom: 1, x: 0, y: 0 });
  const controls = map.mode === '2d' ? flat : deep;
  const [angle, setAngle] = useState<string>('angle');
  const hero = useRef<Turn>({ yaw: 0, pitch: 0 });
  const drag = useRef(dragTracker());
  const dragged = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const layout = useMemo(() => layoutGraph(data, map), [data, map]);
  const { nodes } = layout;
  const focus = route.kind === 'topic' ? nodes.find((node) => node.slug === route.slug) : undefined;
  const back = mapHref(locale) + query;
  const inside = scene?.controls;
  const view = useMemo<View | SceneView>(() => {
    if (!focus) return { kind: route.kind === 'home' ? 'home' : 'map' };
    if (inside) return { kind: 'scene', point: focus.position, camera: inside.camera };
    return { kind: 'focus', point: focus.position };
  }, [focus, inside, route.kind]);
  // A full screen article covers the world: nothing is drawn under it.
  const covered = route.kind === 'topic' && mode === 'full' && !sceneTopic;

  const zoomBy = useCallback(
    (factor: number) => {
      if (inside) {
        inside.zoomBy(factor);
        update({ zoom: inside.zoom });
      } else {
        controls.current.zoom = clamp(controls.current.zoom * factor, 0.5, 4);
      }
    },
    [inside, update, controls],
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
      data-map={map.expanded.join(' ')}
      data-mode={map.mode}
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
          if (before > 0) zoomBy(spread() / before);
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
        if (map.mode === '2d') {
          controls.current.x -= step.dx;
          controls.current.y -= step.dy;
          return;
        }
        setAngle('');
        controls.current.yaw -= step.dx * 0.006;
        controls.current.pitch = clamp(controls.current.pitch - step.dy * 0.004, 0, 1.5);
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
        style={{ position: 'absolute', inset: 0 }}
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
              layout={layout}
              still={still}
              colors={colors}
              controls={controls}
              labels={labels}
              canvas={canvas}
              hover={hover}
              aim={overview ? undefined : last}
              article={focus?.slug}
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
        <canvas ref={canvas} className="map-drawing" />
        {nodes.map((node) => (
          <div
            key={node.slug}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') hover.current = node.slug;
            }}
            onPointerLeave={() => {
              hover.current = undefined;
            }}
          >
            <button
              type="button"
              className="world-node"
              tabIndex={-1}
              data-slug={node.slug}
              onClick={() => openNode(node.slug)}
            />
            <button
              type="button"
              tabIndex={-1}
              className="world-label"
              data-slug={node.slug}
              data-state={node.state === 'untranslated' ? node.state : node.section ? 'section' : node.state}
              data-section={node.section || undefined}
              ref={(element) => {
                if (element) labels.current.set(node.slug, element);
                else labels.current.delete(node.slug);
              }}
              onClick={() => openTopic(node.slug)}
            >
              <bdi>{node.title}</bdi>
              {node.state === 'untranslated' && <span className="tag">RU</span>}
            </button>
          </div>
        ))}
      </div>
      {view.kind === 'map' && (
        <div className="map-camera" onPointerDown={(event) => event.stopPropagation()}>
          <div className="map-group" role="group" aria-label={t('views')}>
            {(['2d', '3d'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={map.mode === mode}
                onClick={() => map.mode !== mode && changeMap({ mode })}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>
          {last && (
            <button type="button" onClick={() => setOverview(!overview)}>
              {t(overview ? 'focus' : 'overviewMap')}
            </button>
          )}
          {map.mode === '3d' && (
            <div className="map-group">
              {(['angle', 'top', 'side'] as const).map((preset) => (
                <button
                  type="button"
                  key={preset}
                  aria-pressed={angle === preset}
                  onClick={() => {
                    setAngle(preset);
                    deep.current.yaw = preset === 'angle' ? 0.35 : 0;
                    deep.current.pitch = { angle: 0.85, top: 0.04, side: 1.5 }[preset];
                  }}
                >
                  {t(preset)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {view.kind === 'map' && (
        <div className="map-controls" onPointerDown={(event) => event.stopPropagation()}>
          <MapBar />
        </div>
      )}
      {view.kind === 'map' && (
        <div className="map-zoom map-group" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" aria-label={t('zoomIn')} onClick={() => zoomBy(1.25)}>
            +
          </button>
          <button type="button" aria-label={t('zoomOut')} onClick={() => zoomBy(0.8)}>
            −
          </button>
        </div>
      )}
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
