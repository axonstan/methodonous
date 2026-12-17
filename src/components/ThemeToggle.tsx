'use client';

import { useTheme } from 'next-themes';
import { useHydrated } from './useHydrated';

export interface ThemeLabels {
  light: string;
  dark: string;
}

// Labels come as props so the "not found" page can use it without next-intl.
export function ThemeToggle({ labels }: { labels: ThemeLabels }) {
  const { resolvedTheme, setTheme } = useTheme();
  // The server does not know the visitor's theme.
  const hydrated = useHydrated();
  if (!hydrated) return <span className="theme-toggle" aria-hidden="true" />;

  const next = resolvedTheme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(next)}
      aria-label={labels[next]}
      title={labels[next]}
    >
      <span aria-hidden="true">{next === 'light' ? '☀' : '☾'}</span>
    </button>
  );
}
