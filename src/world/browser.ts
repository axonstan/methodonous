'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

let webgl: boolean | undefined;

export function supportsWebGL() {
  if (webgl === undefined) {
    const context = document.createElement('canvas').getContext('webgl2');
    webgl = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return webgl;
}

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

function watchVisibility(changed: () => void) {
  document.addEventListener('visibilitychange', changed);
  return () => document.removeEventListener('visibilitychange', changed);
}

/** True while the tab is in the background. */
export const useDocumentHidden = () => useSyncExternalStore(watchVisibility, () => document.hidden, () => false);

const COLORS = ['--bg', '--text', '--node', '--node-scene', '--node-off', '--edge', '--accent', '--sea', '--land', '--coast', '--frontier', '--muted'] as const;

function watchTheme(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const readColors = () => {
  const style = getComputedStyle(document.documentElement);
  return COLORS.map((name) => style.getPropertyValue(name).trim()).join('|');
};

/** The CSS colors of the current theme, for the 3D scenes. */
export function useThemeColors() {
  const value = useSyncExternalStore(watchTheme, readColors, () => '');
  return useMemo(() => {
    const [bg, text, node, nodeScene, nodeOff, edge, accent, sea, land, coast, frontier, muted] = value.split('|');
    return { bg, text, node, nodeScene, nodeOff, edge, accent, sea, land, coast, frontier, muted };
  }, [value]);
}
