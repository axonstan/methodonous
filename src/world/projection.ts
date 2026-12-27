import { simulation, type Layout } from '@/content/layout';
import type { Controls } from './Rig';

type Point = { x: number; y: number; depth: number; r: number; opacity: number };
type Box = { x: number; y: number; r: number; depth: number };
const mix = (from: number, to: number, k: number) => from + (to - from) * k;

function bounds(items: Box[], padding: number) {
  const range = (key: 'x' | 'y') => {
    const lo = Math.min(...items.map((p) => p[key] - p.r)),
      hi = Math.max(...items.map((p) => p[key] + p.r));
    return [(lo + hi) / 2, Math.max(3, (hi - lo) / 2 + padding)];
  };
  const [cx, rx] = range('x'),
    [cy, ry] = range('y');
  const depths = items.map((p) => p.depth);
  return { cx, cy, rx, ry, d0: Math.min(...depths), d1: Math.max(...depths) };
}

// Mutable animation state belongs to one canvas and stays out of the URL.
export function createProjection() {
  let current: Layout | undefined;
  let sim: ReturnType<typeof simulation> | undefined;
  let fit: ReturnType<typeof bounds> | undefined;
  let lastAim: string | undefined;
  let rotation: { yaw: number; pitch: number } | undefined;
  const now = new Map<string, Point>();
  const parents = new Map<string, string | undefined>();
  const radii = new Map<string, number>();
  return (
    layout: Layout,
    width: number,
    height: number,
    controls: Controls,
    still: boolean,
    aim?: string,
    article?: string,
    dt = 1 / 60,
  ) => {
    const { nodes, state, hierarchy, rings, positions, gap } = layout;
    const deep = state.mode === '3d';
    const switched = current?.state.mode !== state.mode;
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 9);
    if (current !== layout || lastAim !== aim) {
      if (switched || lastAim !== aim || current?.state.expanded.join(' ') !== state.expanded.join(' ')) {
        controls.zoom = 1;
        controls.x = controls.y = 0;
      }
      if (switched) {
        now.clear();
        fit = undefined;
      }
      if (current !== layout && !deep) {
        sim = simulation(nodes, hierarchy, state.step, sim?.bodies);
        sim.advance(510);
      }
      current = layout;
      lastAim = aim;
    }
    const live = new Set(nodes.map((n) => n.slug));
    const opened = new Set(state.expanded);
    for (const node of nodes) {
      const { slug, parent, depth } = node;
      parents.set(slug, parent);
      const [x, , y] = positions.get(slug)!;
      const body = sim?.bodies.get(slug);
      const target = {
        x: deep ? x : body!.x,
        y: deep ? y : body!.y,
        depth,
        r: deep ? node.radius * 2.2 : body!.r,
        opacity: 1,
      };
      const previous = now.get(slug);
      const origin = now.get(parent ?? '') ?? target;
      const from = previous ?? { ...origin, r: 0, opacity: 0 };
      now.set(slug, {
        x: mix(from.x, target.x, k),
        y: mix(from.y, target.y, k),
        depth: mix(from.depth, depth, k),
        r: mix(from.r, target.r, k),
        opacity: mix(from.opacity, 1, k),
      });
    }
    for (const [id, p] of now)
      if (!live.has(id)) {
        let parent = parents.get(id);
        while (parent && !live.has(parent)) parent = parents.get(parent);
        const to = now.get(parent ?? '');
        if (to) {
          p.x = mix(p.x, to.x, k);
          p.y = mix(p.y, to.y, k);
          p.depth = mix(p.depth, to.depth, k);
        }
        p.opacity *= 1 - k;
        p.r *= 1 - k;
        if (p.opacity < 0.03) now.delete(id);
      }
    const focus = article ?? (aim && opened.has(aim) ? aim : undefined);
    const items: Box[] = [];
    for (const n of nodes) {
      if (focus && n.slug !== focus && n.parent !== focus && n.slug !== parents.get(focus)) continue;
      const p = now.get(n.slug)!;
      if (deep) {
        const [x, , y] = positions.get(n.slug)!;
        items.push({ x, y, depth: n.depth, r: 1.2 });
      } else items.push(p);
    }
    if (deep)
      for (const ring of rings) if (!focus || ring.id === focus) items.push({ ...ring, r: ring.r + (focus ? 0.6 : 0) });
    if (!items.length) items.push({ x: 0, y: 0, depth: 1, r: 1 });
    const goal = bounds(items, deep ? 0 : 0.8);
    fit ??= goal;
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) fit[key] = mix(fit[key], goal[key], k);
    const { cx, cy, rx, ry, d0, d1 } = fit;
    rotation ??= { yaw: controls.yaw, pitch: controls.pitch };
    rotation.yaw = mix(rotation.yaw, controls.yaw, k);
    rotation.pitch = mix(rotation.pitch, controls.pitch, k);
    const { yaw, pitch } = rotation;
    const { zoom } = controls;
    const cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cyaw = Math.cos(yaw),
      syaw = Math.sin(yaw);
    const span = (d1 - d0) * gap,
      cam = Math.max(rx, ry) * 4 + span;
    const halfW = deep ? rx * Math.abs(cyaw) + ry * Math.abs(syaw) : rx;
    const halfH = deep ? (rx * Math.abs(syaw) + ry * Math.abs(cyaw)) * cp + (span / 2) * sp + 0.8 : ry;
    const scale = Math.max(1, Math.min((width - 90) / (2 * halfW), (height - 130) / (2 * halfH), deep ? 70 : 32)) * zoom;
    function project(x: number, y: number, depth: number) {
      x -= cx;
      y -= cy;
      if (!deep) return { x: width / 2 + x * scale - controls.x, y: height / 2 + y * scale - controls.y, z: 0, f: 1 };
      const z = ((d0 + d1) / 2 - depth) * gap;
      const X = x * cyaw - y * syaw,
        Y = x * syaw + y * cyaw;
      const Z = Y * sp + z * cp,
        f = cam / Math.max(0.1, cam - Z);
      return { x: width / 2 + X * f * scale, y: height / 2 + (Y * cp - z * sp) * f * scale, z: Z, f };
    }
    const at = new Map(
      [...now].map(([id, p]) => {
        const q = project(p.x, p.y, p.depth);
        return [id, { ...q, r: Math.max(3 * p.opacity, p.r * scale * q.f * 0.9), opacity: p.opacity }] as const;
      }),
    );
    for (const id of radii.keys()) if (!opened.has(id)) radii.delete(id);
    const discs = deep
      ? [...rings].reverse().map((ring) => {
          const p = now.get(ring.id)!;
          const r = mix(radii.get(ring.id) ?? 0, ring.r, k);
          radii.set(ring.id, r);
          return Array.from({ length: 72 }, (_, i) => {
            const a = (i / 72) * 2 * Math.PI;
            return project(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.depth + 1);
          });
        })
      : [];
    return { at, discs, opened, parents, rotation };
  };
}
