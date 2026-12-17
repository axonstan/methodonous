'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useHydrated } from '@/components/useHydrated';
import type { SceneInput } from '@/scenes/types';
import { supportsWebGL } from './browser';
import { type MapData, viewFor } from './data';
import { mapHref, parseRoute, type Route } from './route';

export type Mode = 'panel' | 'full';

interface World {
  data: MapData;
  route: Route;
  /** How the article of the current address is shown. */
  mode: Mode;
  /** True once the visitor has been inside the world, so a panel makes sense. */
  visited: boolean;
  /** The view of the map on screen: a section, '' for the top level, or all topics. */
  view: string;
  /** False until hydration, and for browsers without WebGL. */
  enabled: boolean;
  setMode: (mode: Mode) => void;
  fail: () => void;
  /** Opens the article or the scene of a topic. */
  openTopic: (slug: string) => void;
  /** What choosing a node does: a section opens its level, a topic opens itself. */
  openNode: (slug: string) => void;
  /** True when the address belongs to a topic with a scene. */
  sceneTopic: boolean;
  /** Data of that scene, handed over by its page. */
  scene?: SceneInput;
  setScene: (scene: SceneInput | undefined) => void;
  /** Slug of the untranslated topic the visitor has just chosen. */
  notice?: string;
  closeNotice: () => void;
}

const Context = createContext<World | null>(null);

export function useWorld() {
  const world = useContext(Context);
  if (!world) throw new Error('useWorld needs WorldProvider');
  return world;
}

// Survives the remount of the layout on a change of language.
let remembered: { mode: Mode; visited: boolean; view?: string } | undefined;

export function WorldProvider({ data, locale, children }: { data: MapData; locale: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const route = useMemo(() => parseRoute(pathname), [pathname]);
  // An article opened by its address is read full screen.
  const [state, setState] = useState<NonNullable<typeof remembered>>(() => remembered ?? { mode: 'full', visited: false });
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<{ slug: string; pathname: string }>();
  const [scene, setScene] = useState<SceneInput>();
  const sceneTopic = route.kind === 'topic' && data.topics.some((topic) => topic.slug === route.slug && topic.state === 'scene');

  // Anyone who has seen the home screen or the map reads in a panel from then on.
  if (hydrated && (route.kind === 'home' || route.kind === 'map') && (state.mode !== 'panel' || !state.visited)) {
    setState({ ...state, mode: 'panel', visited: true });
  }

  const view = viewFor(data, route, state.view);
  if (hydrated && route.kind !== 'other' && view !== state.view) setState((previous) => ({ ...previous, view }));

  const setMode = useCallback((mode: Mode) => setState((previous) => ({ ...previous, mode })), []);
  const fail = useCallback(() => setFailed(true), []);
  const closeNotice = useCallback(() => setNotice(undefined), []);
  const openTopic = useCallback(
    (slug: string) => {
      if (data.topics.find((topic) => topic.slug === slug)?.state === 'untranslated') setNotice({ slug, pathname });
      else router.push(`/${locale}/knowledge/${slug}`);
    },
    [data, locale, pathname, router],
  );
  const openNode = useCallback(
    (slug: string) => {
      if (data.topics.find((topic) => topic.slug === slug)?.section) router.push(mapHref(locale, slug));
      else openTopic(slug);
    },
    [data, locale, openTopic, router],
  );

  useEffect(() => {
    if (hydrated) remembered = state;
  }, [hydrated, state]);
  const enabled = hydrated && !failed && supportsWebGL();

  const value = useMemo<World>(
    () => ({
      data,
      route,
      ...state,
      view,
      enabled,
      setMode,
      fail,
      openTopic,
      openNode,
      sceneTopic,
      scene: route.kind === 'topic' && scene?.slug === route.slug ? scene : undefined,
      setScene,
      notice: notice?.pathname === pathname ? notice.slug : undefined,
      closeNotice,
    }),
    [data, route, state, view, enabled, setMode, fail, openTopic, openNode, sceneTopic, scene, notice, pathname, closeNotice],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
