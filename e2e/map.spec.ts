import { expect, test, type Page } from '@playwright/test';
import { watchErrors, worldReady } from './helpers';

const topics = (page: Page, name = 'Темы') => page.getByRole('navigation', { name });
const label = (page: Page, slug: string) => page.locator(`.world-label[data-slug="${slug}"]`);

async function center(page: Page, slug: string) {
  const box = (await label(page, slug).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The camera has arrived when a label stops moving. */
async function settled(page: Page, slug: string) {
  let previous = { x: NaN, y: NaN };
  await expect
    .poll(async () => {
      const next = await center(page, slug);
      const moved = Math.hypot(next.x - previous.x, next.y - previous.y);
      previous = next;
      return moved < 0.5;
    })
    .toBe(true);
}

test('the list opens a topic from the keyboard and Back returns to the map', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await topics(page).getByRole('link', { name: 'Альфа' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/ru\/knowledge\/alpha$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Альфа');

  await page.goBack();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await expect(topics(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test('the map shows one node per published topic', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await expect(page.locator('.world-label')).toHaveText(['Альфа', 'Бета', 'Гамма', 'История', 'Раздел', 'Визуализации']);
  await expect(label(page, 'history')).toHaveAttribute('data-state', 'scene');
  await expect(label(page, 'alpha')).toHaveAttribute('data-state', 'article');
});

test('the nodes stay where they are when the language changes', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await settled(page, 'gamma');
  const before = await center(page, 'gamma');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(label(page, 'gamma')).toContainText('Gamma');
  await settled(page, 'gamma');
  const after = await center(page, 'gamma');
  expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(2);
});

test('a topic without a translation is marked and only says so', async ({ page }) => {
  await page.goto('/he/knowledge');
  await worldReady(page);
  await expect(label(page, 'beta')).toHaveAttribute('data-state', 'untranslated');
  await expect(label(page, 'beta')).toContainText('RU');

  await topics(page, 'נושאים').getByRole('link', { name: /Бета/ }).click();
  const notice = page.getByRole('dialog');
  await expect(notice).toContainText('אין תרגום');
  await expect(notice.getByRole('link', { name: 'לקריאה ברוסית' })).toHaveAttribute('href', '/ru/knowledge/beta');
  await expect(page).toHaveURL(/\/he\/knowledge$/);
  await page.keyboard.press('Escape');
  await expect(notice).toHaveCount(0);
});

test('dragging from a node turns the map and opens nothing', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await settled(page, 'gamma');
  const start = await center(page, 'gamma');
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 120, start.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await settled(page, 'gamma');
  const turned = await center(page, 'gamma');
  expect(Math.hypot(turned.x - start.x, turned.y - start.y)).toBeGreaterThan(5);
});

test('pressing a node opens its topic and the camera keeps it beside the panel', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await settled(page, 'alpha');
  await label(page, 'alpha').click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/alpha$/);
  await settled(page, 'alpha');
  const panel = (await page.locator('.article-frame').boundingBox())!;
  expect((await center(page, 'alpha')).x).toBeLessThan(panel.x);
});

for (const locale of ['ru', 'he']) {
  test(`every caption of the map is inside a narrow screen (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(`/${locale}/knowledge`);
    await worldReady(page);
    await settled(page, 'gamma');
    for (const caption of await page.locator('.world-label').all()) {
      const box = (await caption.boundingBox())!;
      expect(box.x, await caption.textContent() ?? '').toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, await caption.textContent() ?? '').toBeLessThanOrEqual(360);
    }
  });
}

test('the wheel brings the map closer and takes it away', async ({ page }) => {
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await settled(page, 'alpha');
  const apart = async () => {
    const [a, b] = [await center(page, 'alpha'), await center(page, 'beta')];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const start = await apart();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, -400);
  await expect.poll(apart).toBeGreaterThan(start * 1.3);
  await page.mouse.wheel(0, 800);
  await expect.poll(apart).toBeLessThan(start);
});
