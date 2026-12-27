import { expect, test } from '@playwright/test';
import { watchErrors, watchScripts, worldReady } from './helpers';

test('the name and the way to the map work before the 3D part has loaded', async ({ page }) => {
  await page.route('**/_next/**/*.js', (route) => route.abort());
  await page.goto('/ru');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('methodonous');
  await page.getByRole('link', { name: 'Открыть карту знаний' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
});

test('opening an article by its address does not download Three.js', async ({ page }) => {
  const three = watchScripts(page, 'WebGLRenderer');
  await page.goto('/ru/knowledge/alpha');
  await page.waitForLoadState('networkidle');
  expect(three).toEqual([]);
  await expect(page.locator('canvas')).toHaveCount(0);

  await page.getByRole('link', { name: 'К карте' }).click();
  await worldReady(page);
  expect(three.length).toBeGreaterThan(0);
});

test('the camera moves through one world without reloading the page', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/ru');
  await worldReady(page);
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'home');
  await page.locator('.world canvas:not(.map-drawing)').evaluate((canvas) => Object.assign(canvas, { marker: 'same' }));

  await page.getByRole('link', { name: 'Открыть карту знаний' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'map');
  expect(await page.locator('.world canvas:not(.map-drawing)').evaluate((canvas) => (canvas as unknown as { marker?: string }).marker)).toBe(
    'same',
  );

  // A new destination before the flight ends.
  await page.goBack();
  await expect(page).toHaveURL(/\/ru$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/ru$/);
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'home');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
