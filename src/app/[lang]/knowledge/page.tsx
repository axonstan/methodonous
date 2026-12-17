import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TopicList } from '@/components/TopicList';
import { pageLocale } from '@/i18n/page';

export async function generateMetadata({ params }: PageProps<'/[lang]/knowledge'>): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: 'map' });
  return { title: t('title') };
}

export default async function KnowledgeMap({ params }: PageProps<'/[lang]/knowledge'>) {
  await pageLocale(params);
  const t = await getTranslations('map');
  return (
    <section className="map-panel">
      <h1>{t('title')}</h1>
      <TopicList />
    </section>
  );
}
