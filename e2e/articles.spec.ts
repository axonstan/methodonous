import { expect, test } from '@playwright/test';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the title and the text are in the page', async ({ page }) => {
    await page.goto('/ru/knowledge/alpha');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Альфа');
    await expect(page.getByRole('article')).toContainText('Первая тема');
  });
});

test('markup, formulas, code and images are shown', async ({ page }) => {
  await page.goto('/ru/knowledge/gamma');
  const article = page.getByRole('article');
  await expect(article.getByRole('table')).toContainText('таблица');
  await expect(article.getByRole('heading', { level: 2 }).first()).toHaveText('Разметка');
  await expect(article.locator('.katex')).toBeVisible();
  await expect(article.locator('pre')).toContainText('const answer = 42;');
  const image = article.getByRole('img', { name: 'Точка' });
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  await expect(article).toContainText('Ссылка на ненаписанное.');
  await expect(article.getByRole('link', { name: 'ненаписанное' })).toHaveCount(0);
});

test('a link between topics opens the other topic', async ({ page }) => {
  await page.goto('/ru/knowledge/alpha');
  await page.getByRole('article').getByRole('link', { name: 'бета' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/beta$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Бета');
});

test('a draft answers 404', async ({ page }) => {
  expect((await page.goto('/ru/knowledge/secret'))?.status()).toBe(404);
});

test.describe('a topic without a translation', () => {
  test('its address says so and offers the Russian version and the map', async ({ page }) => {
    const response = await page.goto('/he/knowledge/beta');
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('אין תרגום');
    await expect(page.getByRole('article')).not.toContainText('Тема только на русском');
    await expect(page.getByRole('link', { name: 'לקריאה ברוסית' })).toHaveAttribute('href', '/ru/knowledge/beta');
    await expect(page.getByRole('link', { name: 'אל המפה' })).toHaveAttribute('href', '/he/knowledge');
  });

  test('a link from an article leads to the same message', async ({ page }) => {
    await page.goto('/he/knowledge/alpha');
    await page.getByRole('article').getByRole('link', { name: 'בטא' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('אין תרגום');
    await page.getByRole('link', { name: 'לקריאה ברוסית' }).click();
    await expect(page.getByRole('article')).toContainText('Тема только на русском');
  });

  test('its missing languages are visible in the switcher but cannot be chosen', async ({ page }) => {
    await page.goto('/ru/knowledge/beta');
    for (const name of [/English/, /עברית/]) {
      const item = page.getByRole('link', { name });
      await expect(item).toHaveAttribute('aria-disabled', 'true');
      await expect(item).toHaveAccessibleName(/перевода нет/);
      await item.click({ force: true });
      await expect(page).toHaveURL(/\/ru\/knowledge\/beta$/);
    }
  });

  test('a scene topic with untranslated events counts as untranslated', async ({ page }) => {
    await page.goto('/ru/knowledge/history');
    await expect(page.getByRole('link', { name: 'English' })).not.toHaveAttribute('aria-disabled');
    await expect(page.getByRole('link', { name: /עברית/ })).toHaveAttribute('aria-disabled', 'true');
    await page.goto('/he/knowledge/history');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('אין תרגום');
  });
});
