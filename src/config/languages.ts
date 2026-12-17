import config from '../../languages.config.json' with { type: 'json' };

export const LOCALES = ['ru', 'en', 'he'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE = 'ru' satisfies Locale;

const RTL: readonly Locale[] = ['he'];
export const direction = (locale: Locale): 'rtl' | 'ltr' => (RTL.includes(locale) ? 'rtl' : 'ltr');

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Enabled languages in the canonical order. The default language cannot be switched off. */
export function resolveEnabled(names: readonly string[]): Locale[] {
  const unknown = names.filter((name) => !isLocale(name));
  if (unknown.length) throw new Error(`Unknown language in the configuration: ${unknown.join(', ')}`);
  return LOCALES.filter((locale) => locale === DEFAULT_LOCALE || names.includes(locale));
}

/** `SITE_LANGUAGES=ru,en` overrides languages.config.json for one build. */
export const enabledLocales: Locale[] = resolveEnabled(
  process.env.SITE_LANGUAGES?.split(',').map((name) => name.trim()) ?? config.enabled,
);

/** Each language is named in itself, so these are not translated. */
export const LOCALE_NAMES: Record<Locale, string> = { ru: 'Русский', en: 'English', he: 'עברית' };
