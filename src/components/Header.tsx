'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { SITE_NAME } from '@/config/site';
import type { Locale } from '@/config/languages';
import { allHref } from '@/world/route';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

export function Header({ locales, topicLocales }: { locales: Locale[]; topicLocales: Record<string, Locale[]> }) {
  const locale = useLocale();
  const t = useTranslations('header');
  const theme = useTranslations('theme');
  const pathname = usePathname();
  const map = `/${locale}/knowledge`;
  return (
    <header className="header">
      <Link className="brand" href={`/${locale}`}>
        {SITE_NAME}
      </Link>
      <nav aria-label={t('nav')}>
        <Link
          href={map}
          aria-current={pathname === map ? 'page' : pathname.startsWith(`${map}/`) || pathname === allHref(locale) ? 'true' : undefined}
        >
          {t('map')}
        </Link>
      </nav>
      <div className="header-tools">
        <LanguageSwitcher locales={locales} topicLocales={topicLocales} />
        <ThemeToggle labels={{ light: theme('light'), dark: theme('dark') }} />
      </div>
    </header>
  );
}
