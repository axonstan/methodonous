'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { SITE_NAME } from '@/config/site';
import type { Locale } from '@/config/languages';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

export function Header({ locales, topicLocales }: { locales: Locale[]; topicLocales: Record<string, Locale[]> }) {
  const locale = useLocale();
  const t = useTranslations('header');
  const theme = useTranslations('theme');
  return (
    <header className="header">
      <Link className="brand" href={`/${locale}`}>
        {SITE_NAME}
      </Link>
      <nav aria-label={t('nav')}>
        <Link href={`/${locale}/knowledge`}>{t('map')}</Link>
      </nav>
      <div className="header-tools">
        <LanguageSwitcher locales={locales} topicLocales={topicLocales} />
        <ThemeToggle labels={{ light: theme('light'), dark: theme('dark') }} />
      </div>
    </header>
  );
}
