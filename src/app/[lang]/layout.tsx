import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { Themes } from '@/components/Themes';
import { getTranslations } from 'next-intl/server';
import { Header } from '@/components/Header';
import { direction, enabledLocales } from '@/config/languages';
import { SITE_NAME } from '@/config/site';
import { getSite } from '@/content/site';
import { pageLocale } from '@/i18n/page';
import type { MapData } from '@/world/data';
import { Stage } from '@/world/Stage';
import { WorldProvider } from '@/world/WorldContext';
import '../globals.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return enabledLocales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: 'site' });
  return { title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` }, description: t('description') };
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const locale = await pageLocale(params);
  const { notes, edges, tree, bySlug } = getSite();
  const topicLocales = Object.fromEntries(notes.map((note) => [note.slug, note.locales]));
  const map: MapData = {
    links: edges,
    topics: tree.map((branch) => {
      const note = bySlug.get(branch.slug)!;
      const translated = note.locales.includes(locale);
      return {
        ...branch,
        title: (translated ? note.texts[locale]! : note.texts.ru).title,
        state: !translated ? 'untranslated' : note.scene ? 'scene' : 'article',
        section: !!branch.children.length,
      };
    }),
  };
  return (
    <html lang={locale} dir={direction(locale)} suppressHydrationWarning>
      <body className="app">
        <Themes>
          <NextIntlClientProvider>
            <WorldProvider data={map} locale={locale}>
              <Header locales={enabledLocales} topicLocales={topicLocales} />
              <Stage>{children}</Stage>
            </WorldProvider>
          </NextIntlClientProvider>
        </Themes>
      </body>
    </html>
  );
}
