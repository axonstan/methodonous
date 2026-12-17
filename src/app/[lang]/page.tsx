import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SITE_NAME } from '@/config/site';
import { pageLocale } from '@/i18n/page';

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const locale = await pageLocale(params);
  const t = await getTranslations('home');
  return (
    <section className="home">
      <h1>{SITE_NAME}</h1>
      <p>{t('tagline')}</p>
      <Link className="button" href={`/${locale}/knowledge`}>
        {t('openMap')}
      </Link>
    </section>
  );
}
