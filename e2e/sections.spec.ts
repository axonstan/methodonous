import { expect, test, type Page } from '@playwright/test';
import { watchErrors, worldReady } from './helpers';

// The fixtures: sec { sub (with a scene) { delta }, epsilon }, beside the flat topics.

const tree = (page: Page) => page.getByRole('navigation', { name: 'Темы' });
const path = (page: Page) => page.getByRole('navigation', { name: 'Путь' });
const views = (page: Page) => page.getByRole('navigation', { name: 'Вид карты' });
const label = (page: Page, slug: string) => page.locator(`.world-label[data-slug="${slug}"]`);
const shown = (page: Page) => page.locator('.world');

async function center(page: Page, slug: string) {
  const box = (await label(page, slug).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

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

async function openMap(page: Page, address = '/ru/knowledge') {
  await page.goto(address);
  await worldReady(page);
}

test('the map shows one level, and choosing a section opens its topics, not its article', async ({ page }) => {
  const errors = watchErrors(page);
  await openMap(page);
  await expect(label(page, 'sec')).toHaveAttribute('data-section', 'true');
  await expect(label(page, 'epsilon')).toHaveCount(0);
  await page.evaluate(() => ((window as { stayed?: boolean }).stayed = true));

  await settled(page, 'sec');
  await label(page, 'sec').click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);
  await expect(page.locator('.world-label')).toHaveText(['Эпсилон', 'Подраздел', 'Альфа']);
  await expect(label(page, 'alpha')).toHaveAttribute('data-ghost', 'true');
  await expect(label(page, 'sub')).toHaveAttribute('data-section', 'true');
  await expect(page.getByRole('article')).toHaveCount(0);
  expect(await page.evaluate(() => (window as { stayed?: boolean }).stayed)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await expect(label(page, 'sec')).toBeVisible();
  await expect(label(page, 'epsilon')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('a neighbour from outside opens like the node on its own level', async ({ page }) => {
  await openMap(page, '/ru/knowledge/sec/map');
  await settled(page, 'alpha');
  await label(page, 'alpha').click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/alpha$/);
  await expect(shown(page)).toHaveAttribute('data-map', '');
});

test('the path leads back up, and the article of a section is its own action', async ({ page }) => {
  await openMap(page, '/ru/knowledge/sub/map');
  await expect(path(page).getByRole('link')).toHaveText(['Все разделы', 'Раздел', 'Подраздел', 'Статья раздела']);
  await path(page).getByRole('link', { name: 'Раздел', exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);

  await path(page).getByRole('link', { name: 'Статья раздела', exact: true }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec$/);
  await expect(page.getByRole('article')).toContainText('Обзор раздела');
  // The node of the section lies one level up.
  await expect(shown(page)).toHaveAttribute('data-map', '');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
});

test('the view switches to all topics and back', async ({ page }) => {
  await openMap(page);
  await views(page).getByRole('link', { name: 'Все темы' }).click();
  await expect(page).toHaveURL(/\/ru\/all-topics$/);
  await expect(page.locator('.world-label')).toHaveText(['Альфа', 'Бета', 'Дельта', 'Эпсилон', 'Гамма', 'История', 'Визуализации']);
  await views(page).getByRole('link', { name: 'По разделам' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await expect(label(page, 'sec')).toBeVisible();
});

test('a section with a scene opens its level, and the scene by the action of its article', async ({ page }) => {
  await openMap(page, '/ru/knowledge/sec/map');
  await settled(page, 'sub');
  await label(page, 'sub').click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sub\/map$/);
  await expect(page.locator('.scene-ui')).toHaveCount(0);

  await path(page).getByRole('link', { name: 'Статья раздела', exact: true }).click();
  await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
  await page.locator('.scene-ui').getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);
});

test('with reduced motion a level is in place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openMap(page);
  await settled(page, 'sec');
  await label(page, 'sec').click();
  await expect(shown(page)).toHaveAttribute('data-map', 'sec');
  await page.waitForTimeout(100);
  const at = await center(page, 'epsilon');
  await page.waitForTimeout(400);
  const later = await center(page, 'epsilon');
  expect(Math.hypot(later.x - at.x, later.y - at.y)).toBeLessThan(2);
});

test('"to the map" leads to the level of the topic, wherever the article was opened from', async ({ page }) => {
  await page.goto('/ru/knowledge/epsilon');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);

  await openMap(page, '/ru/all-topics');
  await settled(page, 'epsilon');
  await label(page, 'epsilon').click();
  await expect(page.locator('.article-frame')).toHaveAttribute('data-mode', 'panel');
  await expect(shown(page)).toHaveAttribute('data-map', '*');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/sec\/map$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/ru\/knowledge\/epsilon$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/ru\/all-topics$/);
});

test('a link in the panel to another section shows the level of that topic', async ({ page }) => {
  await openMap(page, '/ru/knowledge/sub/map');
  await settled(page, 'delta');
  await label(page, 'delta').click();
  await expect(shown(page)).toHaveAttribute('data-map', 'sub');
  await page.getByRole('article').getByRole('link', { name: 'эпсилон' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge\/epsilon$/);
  await expect(shown(page)).toHaveAttribute('data-map', 'sec');
  await expect(label(page, 'epsilon')).toBeVisible();
});

test('the addresses of a level and of all topics open directly', async ({ page }) => {
  for (const [address, heading] of [['/ru/knowledge/sec/map', 'Раздел'], ['/ru/all-topics', 'Все темы']]) {
    const response = await page.goto(address);
    expect(response!.status(), address).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await page.goto(`${address}/`);
    await expect(page).toHaveURL(new RegExp(`${address}$`));
  }
});

test('the header marks the map, and a language stays open on the level of an untranslated section', async ({ page }) => {
  for (const address of ['/ru/knowledge/sec/map', '/ru/all-topics']) {
    await page.goto(address);
    await expect(page.locator('.header').getByRole('link', { name: 'Карта знаний' })).toHaveAttribute('aria-current', 'true');
  }
  await page.goto('/ru/knowledge/sec/map');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/knowledge\/sec\/map$/);
});

test('an untranslated section opens, and only its article says there is no translation', async ({ page }) => {
  await openMap(page, '/he/knowledge');
  await expect(label(page, 'sec')).toContainText('RU');
  await settled(page, 'sec');
  await label(page, 'sec').click();
  await expect(page).toHaveURL(/\/he\/knowledge\/sec\/map$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('.map-bar a.overview').click();
  await expect(page.getByRole('dialog')).toContainText('אין תרגום');
  await expect(page).toHaveURL(/\/he\/knowledge\/sec\/map$/);
});

test('on a narrow screen the captions and the path stay on the screen, clear of the list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await openMap(page, '/ru/knowledge/sec/map');
  await settled(page, 'alpha');
  const list = (await page.locator('.map-panel').boundingBox())!;
  for (const slug of ['epsilon', 'sub', 'alpha']) {
    const box = (await label(page, slug).boundingBox())!;
    expect(box.x, slug).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, slug).toBeLessThanOrEqual(360);
    expect(box.y + box.height, slug).toBeLessThanOrEqual(list.y);
  }
  for (const link of await path(page).getByRole('link').all()) await expect(link).toBeInViewport({ ratio: 1 });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole tree is listed, a section with a link to its level and one to its article', async ({ page }) => {
    await page.goto('/ru/knowledge');
    for (const name of ['Раздел', 'Подраздел', 'Дельта', 'Эпсилон']) {
      await expect(tree(page).getByRole('link', { name, exact: true })).toBeVisible();
    }
    await tree(page).getByRole('link', { name: 'Подраздел', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/ru\/knowledge\/sub\/map$/);
    await expect(tree(page).locator('[aria-current="page"]')).toHaveText('Подраздел');
    await tree(page).getByRole('link', { name: 'Статья раздела: Раздел', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('article')).toContainText('Обзор раздела');
  });
});
