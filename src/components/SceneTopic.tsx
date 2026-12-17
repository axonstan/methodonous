'use client';

import { useEffect } from 'react';
import type { SceneInput } from '@/scenes/types';
import { useWorld } from '@/world/WorldContext';
import { ArticleFrame } from './ArticleFrame';

/** A topic with a scene: the world shows the scene, and without 3D the text stays. */
export function SceneTopic({ input, title, children }: { input: SceneInput; title: string; children: React.ReactNode }) {
  const { enabled, setScene } = useWorld();

  useEffect(() => {
    setScene(input);
    return () => setScene(undefined);
  }, [input, setScene]);

  if (enabled) return <h1 className="visually-hidden">{title}</h1>;
  return <ArticleFrame>{children}</ArticleFrame>;
}
