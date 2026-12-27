'use client';

import { useFrame } from '@react-three/fiber';
import { useState, type RefObject } from 'react';
import { Euler, type Quaternion } from 'three';
import type { Layout } from '@/content/layout';
import type { Controls } from './Rig';
import type { useThemeColors } from './browser';
import { createProjection } from './projection';

interface Props {
  layout: Layout;
  still: boolean;
  colors: ReturnType<typeof useThemeColors>;
  controls: RefObject<Controls>;
  orientation: RefObject<Quaternion>;
  labels: RefObject<Map<string, HTMLButtonElement>>;
  canvas: RefObject<HTMLCanvasElement | null>;
  hover: RefObject<string | undefined>;
  aim?: string;
  article?: string;
}

export function Graph({ layout, still, colors, controls, orientation, labels, canvas, hover, aim, article }: Props) {
  const [project] = useState(createProjection);
  const [turn] = useState(() => new Euler());
  useFrame((_, dt) => {
    const el = canvas.current;
    const context = el?.getContext('2d');
    if (!el || !context || !el.clientWidth || !el.clientHeight) return;
    const w = el.clientWidth,
      h = el.clientHeight,
      dpr = window.devicePixelRatio || 1;
    const g = context;
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.setAttribute('width', String(Math.round(w * dpr)));
      el.setAttribute('height', String(Math.round(h * dpr)));
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const { at, discs, opened, parents, rotation } = project(layout, w, h, controls.current, still, aim, article, dt);
    // The projected graph rotates in the screen plane first, then tilts around X.
    orientation.current.setFromEuler(turn.set(-rotation.pitch, 0, -rotation.yaw));
    const { nodes, edges, hierarchy } = layout;
    const focus = hover.current && at.has(hover.current) ? hover.current : article;
    const chain = new Set<string>();
    for (let id = focus; id; id = parents.get(id)) chain.add(id);
    const mine = edges.filter(([a, b]) => a === focus || b === focus);
    const near = new Set(chain);
    for (const [a, b] of mine) {
      near.add(a);
      near.add(b);
    }
    for (const [a, b] of hierarchy) if (a === focus) near.add(b);
    for (const disc of discs) {
      g.beginPath();
      disc.forEach(({ x, y }, i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = colors.text;
      g.globalAlpha = 0.045;
      g.fill();
      g.strokeStyle = colors.muted;
      g.globalAlpha = 0.45;
      g.lineWidth = 1;
      g.setLineDash([4, 4]);
      g.stroke();
    }
    function line(a: string, b: string, weight = 0) {
      const p = at.get(a)!,
        q = at.get(b)!;
      const on = chain.has(a) && chain.has(b);
      g.globalAlpha = Math.min(p.opacity, q.opacity) * (weight ? 0.9 : focus && !on ? 0.25 : 1);
      g.strokeStyle = on || weight ? colors.text : colors.edge;
      g.lineWidth = weight ? 1.2 + Math.log2(weight) * 0.45 : on ? 2.4 : 1.2;
      g.setLineDash(weight ? [2, 4] : []);
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(q.x, q.y);
      g.stroke();
    }
    for (const [a, b] of hierarchy) line(a, b);
    for (const [a, b, weight] of mine) line(a, b, weight);
    g.setLineDash([]);
    function circle(x: number, y: number, r: number, fill: string, width = 0) {
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (width) {
        g.lineWidth = width;
        g.stroke();
      }
    }
    const byId = new Map(nodes.map((n) => [n.slug, n]));
    const groups = layout.groups;
    const taken: { x: number; y: number; w: number; h: number }[] = [];
    const captions = [];
    let order = 0;
    for (const [id, { x, y, r, z, opacity }] of [...at].sort((a, b) => a[1].z - b[1].z)) {
      const n = byId.get(id);
      const open = opened.has(id);
      const color = n?.state === 'untranslated' ? colors.muted : colors.node;
      const alpha = opacity * (focus && !near.has(id) ? 0.3 : 1);
      g.globalAlpha = alpha;
      g.strokeStyle = color;
      circle(x, y, r, open ? colors.bg : color, open ? 2.5 : 0);
      if (n?.section) {
        circle(x, y, r + 4, '', 1.2);
        if (!open)
          n.children.forEach((kid, i) => {
            const a = (i / n.children.length) * 2 * Math.PI + 0.6;
            circle(x + Math.cos(a) * (r + 11), y + Math.sin(a) * (r + 11), groups.has(kid) ? 2.6 : 1.8, colors.muted);
          });
      }
      const label = labels.current.get(id);
      if (!n || !label) continue;
      const hit = label.previousElementSibling as HTMLButtonElement;
      const radius = Math.max(12, r + 6);
      hit.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      hit.style.width = hit.style.height = 2 * radius + 'px';
      hit.style.zIndex = String(++order);
      taken.push({ x: x - radius, y: y - radius, w: 2 * radius, h: 2 * radius });
      const font = layout.state.mode === '3d' ? Math.max(11, 14 - n.depth) : Math.max(11, Math.min(15, 10 + r / 5));
      label.style.fontSize = font + 'px';
      label.style.opacity = String(alpha * Math.max(0, 2 * opacity - 1));
      captions.push({
        label,
        x,
        y,
        gap: Math.max(r + (n.section ? 12 : 7), 13),
        rank: (open ? 20 : 0) + (n.section ? 10 : 0) + r * 0.5 + z / 100,
      });
    }
    g.globalAlpha = 1;
    for (const { label, x, y, gap } of captions.sort((a, b) => b.rank - a.rank)) {
      const width = label.offsetWidth,
        height = label.offsetHeight;
      const left = Math.max(0, Math.min(w - width, x - width / 2));
      const slot =
        x >= 0 &&
        x <= w &&
        y >= 0 &&
        y <= h &&
        [
          [left, y + gap],
          [left, y - gap - height],
          [x + gap, y - height / 2],
          [x - gap - width, y - height / 2],
        ].find(
          ([a, b]) =>
            a >= 0 &&
            b >= 0 &&
            a + width <= w &&
            b + height <= h &&
            !taken.some((o) => a < o.x + o.w && a + width > o.x && b < o.y + o.h && b + height > o.y),
        );
      label.style.visibility = slot ? 'visible' : 'hidden';
      if (slot) {
        taken.push({ x: slot[0], y: slot[1], w: width, h: height });
        label.style.transform = `translate(${slot[0]}px,${slot[1]}px)`;
      }
    }
  }, -1);
  return null;
}
