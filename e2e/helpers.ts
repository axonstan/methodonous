import { expect, type Page } from '@playwright/test';

/** Collects console errors and uncaught exceptions of the page. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Downloaded scripts whose source contains the marker. */
export function watchScripts(page: Page, marker: string): string[] {
  const found: string[] = [];
  page.on('response', async (response) => {
    if (!response.url().endsWith('.js')) return;
    const body = await response.text().catch(() => '');
    if (body.includes(marker)) found.push(response.url());
  });
  return found;
}

export async function worldReady(page: Page) {
  await expect(page.locator('.world canvas:not(.map-drawing)')).toBeVisible();
  await expect(page.locator('.world[data-ready]')).toBeAttached();
}
