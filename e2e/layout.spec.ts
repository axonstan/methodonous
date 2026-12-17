import { expect, test, type Page } from '@playwright/test';

const centerX = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).boundingBox())!;
  return box.x + box.width / 2;
};

test('the header is mirrored in a right-to-left language', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  expect(await centerX(page, '.brand')).toBeLessThan(await centerX(page, '.header-tools'));

  await page.goto('/he/knowledge');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  expect(await centerX(page, '.brand')).toBeGreaterThan(await centerX(page, '.header-tools'));
});

test('pages do not scroll sideways on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  for (const path of ['/ru', '/he', '/he/knowledge', '/ru/knowledge/alpha']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
    await expect(page.locator('.header-tools')).toBeInViewport({ ratio: 1 });
  }
});

for (const locale of ['ru', 'en']) {
  test(`on a small phone the panels of a scene do not cover each other (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`/${locale}/knowledge/history`);
    await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
    const boxes = await Promise.all(
      ['.scene-bar', '.timeline', '.scene-card'].map(async (name) => (await page.locator(name).boundingBox())!),
    );
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height - 1);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });
}
