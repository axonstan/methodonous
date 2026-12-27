import { TopicLink } from './TopicLink';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/config/languages';

export async function NoTranslation({ locale, slug, title }: { locale: Locale; slug: string; title: string }) {
  const t = await getTranslations({ locale, namespace: 'noTranslation' });
  return (
    <article className="article">
      <h1>{t('title')}</h1>
      <p>
        <bdi lang="ru">{title}</bdi>
      </p>
      <p>{t('text')}</p>
      <p className="actions">
        <TopicLink href={`/ru/knowledge/${slug}`}>
          {t('readRussian')}
        </TopicLink>
      </p>
    </article>
  );
}
