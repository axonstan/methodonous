import { expect, test } from '@playwright/test';

test('articles are set in the fonts the site serves itself, Cyrillic included', async ({ page }) => {
  await page.goto('/ru/knowledge/gamma');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('font-family', /^"?IBM Plex Mono/);
  await expect(page.locator('.article p').first()).toHaveCSS('font-family', /^"?IBM Plex Sans/);
  const cyrillic = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((face) => face.status === 'loaded' && /400-45F/i.test(face.unicodeRange))
      .map((face) => face.family.replace(/"/g, ''));
  });
  expect(cyrillic).toEqual(expect.arrayContaining(['IBM Plex Sans', 'IBM Plex Mono']));
});

test('the header marks the section the visitor is in', async ({ page }) => {
  const section = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Карта знаний' });
  await page.goto('/ru');
  await expect(section).not.toHaveAttribute('aria-current');
  await page.goto('/ru/knowledge');
  await expect(section).toHaveAttribute('aria-current', 'page');
  await page.goto('/ru/knowledge/gamma');
  await expect(section).toHaveAttribute('aria-current', 'true');
});
