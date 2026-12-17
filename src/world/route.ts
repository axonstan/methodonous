export type Route = { kind: 'home' } | { kind: 'map' } | { kind: 'topic'; slug: string } | { kind: 'other' };

/** `/<lang>`, `/<lang>/knowledge`, `/<lang>/knowledge/<slug>` */
export function parseRoute(pathname: string): Route {
  const [, , section, slug, rest] = pathname.split('/');
  if (!section) return { kind: 'home' };
  if (section !== 'knowledge' || rest) return { kind: 'other' };
  return slug ? { kind: 'topic', slug } : { kind: 'map' };
}
