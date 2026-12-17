import { expect, test } from '@playwright/test';
import { worldReady } from './helpers';

test('every request of a walk through the site goes to its own server', async ({ page }) => {
  const requested: string[] = [];
  page.context().on('request', (request) => requested.push(request.url()));

  await page.goto('/ru');
  await worldReady(page);
  await page.getByRole('link', { name: 'Открыть карту знаний' }).click();
  const topics = page.getByRole('navigation', { name: 'Темы' });
  await topics.getByRole('link', { name: 'Гамма' }).click();
  await expect(page.getByRole('article').locator('.katex')).toBeVisible();
  await page.getByRole('link', { name: 'К карте' }).click();
  await topics.getByRole('link', { name: 'Визуализации' }).click();
  await expect(page.locator('.viz-derivative').first()).toBeVisible();
  await page.getByRole('link', { name: 'К карте' }).click();
  await topics.getByRole('link', { name: 'История' }).click();
  await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
  await page.waitForLoadState('networkidle');

  expect(requested.length).toBeGreaterThan(10);
  // data: and blob: URLs are made inside the page and leave no request.
  const foreign = requested.filter((url) => /^(https?|wss?):/.test(url) && new URL(url).host !== '127.0.0.1:4173');
  expect(foreign).toEqual([]);
});
