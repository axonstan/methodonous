import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ArticleBody } from '@/components/ArticleBody';
import { ArticleFrame } from '@/components/ArticleFrame';
import { MapPanel } from '@/components/MapPanel';
import { NoTranslation } from '@/components/NoTranslation';
import { SceneTopic } from '@/components/SceneTopic';
import { enabledLocales } from '@/config/languages';
import { renderArticle } from '@/content/render';
import { getSite } from '@/content/site';
import { pageLocale } from '@/i18n/page';
import { formatYear, sortByTime } from '@/scenes/globe-timeline/geo';

export const dynamicParams = false;

const isSection = (slug: string) => getSite().notes.some((note) => note.parent === slug);

// Every topic has a page in every enabled language: without a translation it
// says so instead of answering "not found". A section has a second one, its
// level of the map. Both are one route, because a static export refuses a route
// without pages, and there may be no sections at all.
export function generateStaticParams() {
  return enabledLocales.flatMap((lang) =>
    getSite().notes.flatMap(({ slug }) => [
      { lang, slug, view: [] as string[] },
      ...(isSection(slug) ? [{ lang, slug, view: ['map'] }] : []),
    ]),
  );
}

type Params = PageProps<'/[lang]/knowledge/[slug]/[[...view]]'>['params'];

async function topic(params: Params) {
  const locale = await pageLocale(params);
  const { slug, view } = await params;
  const note = getSite().bySlug.get(slug);
  if (!note) notFound();
  const level = Boolean(view?.length);
  if (level && (view!.join('/') !== 'map' || !isSection(slug))) notFound();
  return { locale, note, level };
}

export async function generateMetadata({ params }: PageProps<'/[lang]/knowledge/[slug]/[[...view]]'>): Promise<Metadata> {
  const { locale, note, level } = await topic(params);
  if (note.locales.includes(locale)) return { title: note.texts[locale]!.title };
  if (level) return { title: note.texts.ru.title };
  const t = await getTranslations({ locale, namespace: 'noTranslation' });
  return { title: t('title') };
}

export default async function Topic({ params }: PageProps<'/[lang]/knowledge/[slug]/[[...view]]'>) {
  const { locale, note, level } = await topic(params);
  if (level) {
    const translated = note.locales.includes(locale) ? note.texts[locale] : undefined;
    return <MapPanel title={translated ? translated.title : <bdi lang="ru">{note.texts.ru.title}</bdi>} />;
  }
  if (!note.locales.includes(locale)) {
    return (
      <ArticleFrame key={note.slug}>
        <NoTranslation locale={locale} slug={note.slug} title={note.texts.ru.title} />
      </ArticleFrame>
    );
  }
  const { title, body } = note.texts[locale]!;
  const { tree } = renderArticle(body, { locale, topics: new Set(getSite().bySlug.keys()) });
  const text = (
    <article className="article">
      <h1>{title}</h1>
      <ArticleBody tree={tree} locale={locale} />
    </article>
  );
  if (!note.scene) return <ArticleFrame key={note.slug}>{text}</ArticleFrame>;

  const labels: Record<string, string> = (await import(`@/scenes/${note.scene}/messages/${locale}.json`)).default;
  const events = sortByTime(note.events!).map((event) => ({
    year: event.year,
    lat: event.lat,
    lon: event.lon,
    title: event.title[locale]!,
    text: event.text[locale]!,
  }));
  return (
    <SceneTopic key={note.slug} input={{ slug: note.slug, id: note.scene, events, labels }} title={title}>
      <article className="article">
        <h1>{title}</h1>
        <ArticleBody tree={tree} locale={locale} />
        <h2>{labels.events}</h2>
        <ol className="events">
          {events.map((event) => (
            <li key={`${event.year} ${event.title}`}>
              <bdi>{formatYear(event.year, labels.beforeEra)}</bdi>: <strong>{event.title}</strong>. {event.text}
            </li>
          ))}
        </ol>
      </article>
    </SceneTopic>
  );
}
