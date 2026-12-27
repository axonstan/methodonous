import { expect, test, type Page } from '@playwright/test';
import { worldReady } from './helpers';

const frame = (page: Page) => page.locator('.article-frame');

async function openFromMap(page: Page, locale: string, list: string, topic: string) {
  await page.goto(`/${locale}/knowledge`);
  await worldReady(page);
  if (page.viewportSize()!.width < 720) await page.getByRole('button', { name: 'Показать содержание' }).click();
  await page.getByRole('navigation', { name: list }).getByRole('link', { name: topic }).click();
  await expect(frame(page)).toHaveAttribute('data-mode', 'panel');
}

test('a panel expands to full screen and back without rebuilding the article', async ({ page }) => {
  await openFromMap(page, 'ru', 'Темы', 'Альфа');
  // An element the page knows nothing about survives only if the article stays in place.
  await page.locator('.article').evaluate((article) => {
    const input = document.createElement('input');
    input.id = 'probe';
    article.append(input);
  });
  await page.locator('#probe').fill('осталось');

  await page.getByRole('button', { name: 'Развернуть' }).click();
  await expect(frame(page)).toHaveAttribute('data-mode', 'full');
  expect((await frame(page).boundingBox())!.width).toBe(page.viewportSize()!.width);
  await page.getByRole('button', { name: 'Свернуть' }).click();
  await expect(frame(page)).toHaveAttribute('data-mode', 'panel');
  await expect(page.locator('#probe')).toHaveValue('осталось');
});

test('a link inside the panel opens the other topic in the panel', async ({ page }) => {
  await openFromMap(page, 'ru', 'Темы', 'Альфа');
  await page.getByRole('article').getByRole('link', { name: 'гамма' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/gamma$/);
  await expect(frame(page)).toHaveAttribute('data-mode', 'panel');
  await expect(page.locator('.world')).toHaveAttribute('data-focus', 'gamma');
});

test('an article opened by its address is full screen, with a way to the map', async ({ page }) => {
  await page.goto('/ru/knowledge/alpha');
  await expect(frame(page)).toHaveAttribute('data-mode', 'full');
  await expect(page.getByRole('button', { name: 'Свернуть' })).toHaveCount(0);
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
});

test('in a right-to-left language the panel is on the left and the node to its right', async ({ page }) => {
  await openFromMap(page, 'he', 'נושאים', 'אלפא');
  const panel = async () => (await frame(page).boundingBox())!;
  expect((await panel()).x).toBe(0);
  await expect
    .poll(async () => {
      const node = (await page.locator('.world-label[data-slug="alpha"]').boundingBox())!;
      return node.x + node.width / 2 > (await panel()).width;
    })
    .toBe(true);
});

test('on a narrow screen the article takes the whole width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await openFromMap(page, 'ru', 'Темы', 'Гамма');
  expect((await frame(page).boundingBox())!.width).toBe(375);
  await expect(page.getByRole('button', { name: 'Развернуть' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Показать содержание' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
});

test('expanding and collapsing keeps the reading position', async ({ page }) => {
  await openFromMap(page, 'ru', 'Темы', 'Гамма');
  const heading = page.getByRole('heading', { name: 'Раздел 5' });
  await heading.evaluate((node) => node.scrollIntoView({ block: 'start' }));
  const fromTop = async () => (await heading.boundingBox())!.y - (await frame(page).boundingBox())!.y;
  const before = await fromTop();

  await page.getByRole('button', { name: 'Развернуть' }).click();
  await expect(frame(page)).toHaveAttribute('data-mode', 'full');
  expect(Math.abs((await fromTop()) - before)).toBeLessThan(60);
  await page.getByRole('button', { name: 'Свернуть' }).click();
  await expect(frame(page)).toHaveAttribute('data-mode', 'panel');
  expect(Math.abs((await fromTop()) - before)).toBeLessThan(60);
});
