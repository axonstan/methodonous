'use client';

import { useCallback, useEffect, useState } from 'react';
import { SCENES, type SceneModule } from '@/scenes/registry';
import type { SceneInput } from '@/scenes/types';

interface Entry {
  input: SceneInput;
  module?: SceneModule;
  controls?: ReturnType<SceneModule['createControls']>;
  state: SceneModule['initialState'];
  failed?: boolean;
}

/** Loads the scene of the current address and holds its state until the visitor leaves. */
export function useScene(input: SceneInput | undefined) {
  const [entry, setEntry] = useState<Entry>();

  useEffect(() => {
    if (!input) return;
    let current = true;
    SCENES[input.id]().then(
      (module) =>
        current && setEntry({ input, module, controls: module.createControls(), state: module.initialState }),
      () =>
        current && setEntry({ input, failed: true, state: { status: 'failed', selected: 0, flat: false, borders: true, zoom: 1 } }),
    );
    return () => {
      current = false;
      setEntry(undefined);
    };
  }, [input]);

  const update = useCallback((change: Partial<SceneModule['initialState']>) => {
    setEntry((previous) => previous && { ...previous, state: { ...previous.state, ...change } });
  }, []);

  return { scene: entry?.input === input ? entry : undefined, update };
}
