import { expect, test } from '@playwright/test';
import { watchErrors, watchScripts } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
});

test('the map is a list of topics with their links, and every article opens', async ({ page }) => {
  const errors = watchErrors(page);
  const three = watchScripts(page, 'WebGLRenderer');
  await page.goto('/ru');
  await page.getByRole('link', { name: 'Открыть карту знаний' }).click();
  const list = page.getByRole('navigation', { name: 'Темы' });
  const beta = list.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Бета' }) });
  await expect(beta).toContainText('Связано: Альфа');
  await expect(page.locator('canvas')).toHaveCount(0);
  expect((await page.locator('.map-panel').boundingBox())!.width).toBe(page.viewportSize()!.width);

  await list.getByRole('link', { name: 'Альфа' }).click();
  await expect(page.locator('.article-frame')).toHaveAttribute('data-mode', 'full');
  await expect(page.getByRole('article')).toContainText('Первая тема');
  await expect(page.getByRole('button', { name: /Развернуть|Свернуть/ })).toHaveCount(0);
  expect(three).toEqual([]);
  expect(errors).toEqual([]);
});

test('a scene topic is shown as its text version', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'История' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'История' })).toBeVisible();
  await expect(page.getByRole('article').getByRole('listitem')).toHaveCount(3);
  await expect(page.locator('.scene-ui')).toHaveCount(0);
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page.getByRole('navigation', { name: 'Темы' })).toBeVisible();
});

test('sections are listed as a tree, and a section and its article open from the keyboard', async ({ page }) => {
  await page.goto('/ru/knowledge');
  const list = page.getByRole('navigation', { name: 'Темы' });
  await expect(list.getByRole('link', { name: 'Дельта', exact: true })).toBeVisible();
  await list.getByRole('link', { name: 'Раздел', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);
  await list.getByRole('link', { name: 'Статья раздела: Раздел', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article')).toContainText('Обзор раздела');
});
