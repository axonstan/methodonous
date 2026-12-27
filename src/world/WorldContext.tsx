'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useHydrated } from '@/components/useHydrated';
import type { SceneInput } from '@/scenes/types';
import { supportsWebGL } from './browser';
import { toggleBranch } from '@/content/views';
import { type MapData, type MapState, mapQuery, readMap } from './data';
import { mapHref, parseRoute, type Route } from './route';

export type Mode = 'panel' | 'full';

interface World {
  data: MapData;
  route: Route;
  /** How the article of the current address is shown. */
  mode: Mode;
  /** True once the visitor has been inside the world, so a panel makes sense. */
  visited: boolean;
  view: MapState;
  query: string;
  last?: string;
  overview: boolean;
  setOverview: (value: boolean) => void;
  changeMap: (patch: Partial<MapState>, replace?: boolean) => void;
  /** False until hydration, and for browsers without WebGL. */
  enabled: boolean;
  setMode: (mode: Mode) => void;
  fail: () => void;
  /** Opens the article or the scene of a topic. */
  openTopic: (slug: string) => void;
  /** What choosing a node does: a section toggles its children, a topic opens itself. */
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
let remembered: { mode: Mode; visited: boolean } | undefined;

function subscribe(refresh: () => void) {
  window.addEventListener('popstate', refresh);
  window.addEventListener('mapchange', refresh);
  return () => {
    window.removeEventListener('popstate', refresh);
    window.removeEventListener('mapchange', refresh);
  };
}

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
  const sceneTopic =
    route.kind === 'topic' && data.topics.some((topic) => topic.slug === route.slug && topic.state === 'scene');

  // Anyone who has seen the home screen or the map reads in a panel from then on.
  if (hydrated && (route.kind === 'home' || route.kind === 'map') && (state.mode !== 'panel' || !state.visited)) {
    setState({ ...state, mode: 'panel', visited: true });
  }

  const [last, setLast] = useState<string>();
  const [overview, setOverview] = useState(true);
  useEffect(() => {
    const reset = () => {
      setLast(undefined);
      setOverview(true);
    };
    window.addEventListener('popstate', reset);
    return () => window.removeEventListener('popstate', reset);
  }, []);
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => '',
  );
  const view = useMemo(() => readMap(data.topics, route, search), [data, route, search]);
  const query = mapQuery(data.topics, view);
  useEffect(() => {
    if (hydrated && route.kind === 'map' && (route.section || route.all)) {
      router.replace(mapHref(locale) + query);
    }
  }, [hydrated, route, locale, router, query]);

  const changeMap = useCallback(
    (patch: Partial<MapState>, replace = false) => {
      if (patch.expanded) {
        setLast(undefined);
        setOverview(true);
      }
      const href = mapHref(locale) + mapQuery(data.topics, { ...view, ...patch });
      if (route.kind !== 'map') router.push(href);
      else {
        if (replace) history.replaceState(null, '', href);
        else history.pushState(null, '', href);
        window.dispatchEvent(new Event('mapchange'));
      }
    },
    [data, locale, route, router, view],
  );

  const setMode = useCallback((mode: Mode) => setState((previous) => ({ ...previous, mode })), []);
  const fail = useCallback(() => setFailed(true), []);
  const closeNotice = useCallback(() => setNotice(undefined), []);
  const openTopic = useCallback(
    (slug: string) => {
      if (data.topics.find((topic) => topic.slug === slug)?.state === 'untranslated') setNotice({ slug, pathname });
      else router.push(`/${locale}/knowledge/${slug}${query}`);
    },
    [data, locale, pathname, router, query],
  );
  const openNode = useCallback(
    (slug: string) => {
      const node = data.topics.find((n) => n.slug === slug);
      if (node?.section) {
        changeMap({ expanded: toggleBranch(data.topics, view.expanded, slug) });
        const aim = view.expanded.includes(slug) ? node.parent : slug;
        setLast(aim);
        setOverview(!aim);
      } else openTopic(slug);
    },
    [data, view, changeMap, openTopic],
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
      query,
      changeMap,
      last,
      overview,
      setOverview,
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
    [
      data,
      route,
      state,
      view,
      query,
      changeMap,
      last,
      overview,
      enabled,
      setMode,
      fail,
      openTopic,
      openNode,
      sceneTopic,
      scene,
      notice,
      pathname,
      closeNotice,
    ],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
