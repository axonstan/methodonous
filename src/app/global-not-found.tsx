import type { Metadata } from 'next';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Themes } from '@/components/Themes';
import { DEFAULT_LOCALE } from '@/config/languages';
import messages from '../../messages/ru.json';
import './globals.css';

export const metadata: Metadata = { title: messages.notFound.title };

// One static file answers every unknown address, so it speaks the default language.
export default function NotFound() {
  return (
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning>
      <body>
        <Themes>
          <main>
            <h1>{messages.notFound.title}</h1>
            <p>
              <a href={`/${DEFAULT_LOCALE}`}>{messages.notFound.back}</a>
            </p>
            <ThemeToggle labels={messages.theme} />
          </main>
        </Themes>
      </body>
    </html>
  );
}
