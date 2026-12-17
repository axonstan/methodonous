export type Route =
  | { kind: 'home' }
  /** The top level, one section of the map, or all topics at once. */
  | { kind: 'map'; section?: string; all?: true }
  | { kind: 'topic'; slug: string }
  | { kind: 'other' };

/**
 * `/<lang>`, `/<lang>/knowledge`, `/<lang>/knowledge/<slug>`,
 * `/<lang>/knowledge/<slug>/map`, `/<lang>/all-topics`
 */
export function parseRoute(pathname: string): Route {
  const [, , page, slug, view, rest] = pathname.split('/');
  if (!page) return { kind: 'home' };
  if (page === 'all-topics' && !slug) return { kind: 'map', all: true };
  if (page !== 'knowledge' || rest) return { kind: 'other' };
  if (view) return view === 'map' ? { kind: 'map', section: slug } : { kind: 'other' };
  return slug ? { kind: 'topic', slug } : { kind: 'map' };
}

/** The address of a level of the map: of a section, or the top one. */
export const mapHref = (locale: string, section?: string) =>
  `/${locale}/knowledge${section ? `/${section}/map` : ''}`;

export const allHref = (locale: string) => `/${locale}/all-topics`;
