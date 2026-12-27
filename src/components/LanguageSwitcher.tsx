'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { LOCALE_NAMES, type Locale } from '@/config/languages';
import { useWorld } from '@/world/WorldContext';
import { parseRoute } from '@/world/route';

export function LanguageSwitcher({
  locales,
  topicLocales,
}: {
  locales: Locale[];
  topicLocales: Record<string, Locale[]>;
}) {
  const { query } = useWorld();
  const current = useLocale();
  const pathname = usePathname();
  const t = useTranslations('header');
  const route = parseRoute(pathname);
  const rest = pathname.split('/').slice(2).join('/');
  // A level of the map opens in any language: only an article needs a translation.
  const translated = route.kind === 'topic' ? topicLocales[route.slug] : undefined;

  // With one language there is nothing to switch.
  if (locales.length < 2) return null;

  return (
    <ul className="languages" aria-label={t('language')}>
      {locales.map((locale) => (
        <li key={locale}>
          {locale !== current && translated && !translated.includes(locale) ? (
            <span role="link" aria-disabled="true" title={t('noTranslation')}>
              <span lang={locale}>{LOCALE_NAMES[locale]}</span>
              <span className="visually-hidden"> ({t('noTranslation')})</span>
            </span>
          ) : (
            <Link
              href={`/${locale}${rest && `/${rest}`}${query}`}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? 'true' : undefined}
            >
              {LOCALE_NAMES[locale]}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
