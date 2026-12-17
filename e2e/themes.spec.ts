import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const theme = (page: Page) => page.locator('html');
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

for (const scheme of ['light', 'dark'] as const) {
  test(`the first visit follows the ${scheme} system theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/ru');
    await expect(theme(page)).toHaveAttribute('data-theme', scheme);
  });

  test(`text is readable in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/ru', '/ru/knowledge', '/he/knowledge/gamma', '/ru/knowledge/gamma']) {
      await page.goto(path);
      await expect(theme(page)).toHaveAttribute('data-theme', scheme);
      const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(violations, path).toEqual([]);
    }
  });
}

test('the chosen theme is remembered and applied before anything else loads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/ru');
  const dark = await background(page);
  await page.getByRole('button', { name: 'Светлая тема' }).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  const light = await background(page);
  expect(light).not.toBe(dark);

  // With the scripts of the site blocked only what is inlined in the page runs:
  // if the colour is already right, the dark variant was never painted.
  await page.route('**/_next/**/*.js', (route) => route.abort());
  await page.reload();
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  expect(await background(page)).toBe(light);
});

test('the theme survives a change of language', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/ru/knowledge');
  await page.getByRole('button', { name: 'Светлая тема' }).click();
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/knowledge$/);
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Dark theme' })).toBeVisible();
});

test('the "not found" screen uses the chosen theme and can change it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/ru');
  await page.getByRole('button', { name: 'Светлая тема' }).click();
  await page.goto('/ru/nowhere');
  await expect(theme(page)).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Тёмная тема' }).click();
  await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`scenes and visualizations are readable in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const check = async (where: string) => {
      const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
      expect(violations, where).toEqual([]);
    };
    await page.goto('/ru/knowledge/viz');
    const injection = page.locator('.viz-injection');
    await expect(injection).toBeVisible();
    await check('visualizations');
    await injection.getByRole('button', { name: 'Косвенная инъекция' }).click();
    await check('leaked answer');
    await page.goto('/ru/knowledge/history');
    await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
    await check('scene');
  });
}
