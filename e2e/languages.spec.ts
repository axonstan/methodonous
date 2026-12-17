import { expect, test } from '@playwright/test';

const WITHOUT_HEBREW = 'http://127.0.0.1:4174';

test('an address without a language prefix is redirected to Russian', async ({ page, request }) => {
  const response = await request.get('/knowledge', { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  expect(response.headers().location).toBe('/ru/knowledge');

  await page.goto('/knowledge');
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/ru$/);
});

test('a trailing slash leads to the same screen and never off the site', async ({ request }) => {
  const slash = await request.get('/ru/knowledge/', { maxRedirects: 0 });
  expect(slash.headers().location).toBe('/ru/knowledge');
  for (const path of ['//example.com/', '/%5Cexample.com/']) {
    const response = await request.get(`http://127.0.0.1:4173${path}`, { maxRedirects: 0 });
    // A path on this site: one leading slash, not a protocol-relative address.
    expect(response.headers().location ?? '/').toMatch(/^\/(?![/\\])/);
  }
});

test('switching the language keeps the screen', async ({ page }) => {
  await page.goto('/ru/knowledge/alpha');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/knowledge\/alpha$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alpha');
  await expect(page.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
});

test('an unknown address answers 404', async ({ page }) => {
  const response = await page.goto('/ru/nowhere');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страница не найдена');
});

test('a disabled language is not offered and its addresses answer 404', async ({ page, request }) => {
  await page.goto(`${WITHOUT_HEBREW}/ru/knowledge`);
  await expect(page.getByRole('link', { name: 'English' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'עברית' })).toHaveCount(0);
  for (const path of ['/he', '/he/knowledge', '/he/knowledge/alpha']) {
    expect((await request.get(`${WITHOUT_HEBREW}${path}`, { maxRedirects: 0 })).status()).toBe(404);
  }
});
