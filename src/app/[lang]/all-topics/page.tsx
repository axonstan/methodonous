import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { MapPanel } from '@/components/MapPanel';
import { pageLocale } from '@/i18n/page';

export async function generateMetadata({ params }: PageProps<'/[lang]/all-topics'>): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: 'map' });
  return { title: t('allTopics') };
}

export default async function AllTopics({ params }: PageProps<'/[lang]/all-topics'>) {
  await pageLocale(params);
  const t = await getTranslations('map');
  return <MapPanel title={t('allTopics')} />;
}
