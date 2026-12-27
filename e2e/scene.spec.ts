import { expect, type Page, test } from '@playwright/test';
import { watchErrors, worldReady } from './helpers';

const timeline = (page: Page) => page.getByRole('group', { name: 'События по времени' });
const card = (page: Page) => page.locator('.scene-card');
const marker = (page: Page, year: number) => page.locator(`.scene-marker[data-year="${year}"]`);
const zoomLevel = async (page: Page) => Number(await page.locator('.scene-ui').getAttribute('data-zoom'));

async function center(page: Page, year: number) {
  const box = (await marker(page, year).boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Waits until the marker stops moving. */
async function settled(page: Page, year: number) {
  let previous = { x: NaN, y: NaN };
  await expect
    .poll(async () => {
      const next = await center(page, year);
      const moved = Math.hypot(next.x - previous.x, next.y - previous.y);
      previous = next;
      return moved < 0.5;
    })
    .toBe(true);
}

async function open(page: Page, path = '/ru/knowledge/history') {
  await page.goto(path);
  await worldReady(page);
  await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
}

test('the camera flies into the node; map data is downloaded only then and Back leaves', async ({ page }) => {
  const errors = watchErrors(page);
  const data: string[] = [];
  page.on('request', (request) => request.url().includes('/data/') && data.push(request.url()));

  await page.goto('/ru/knowledge');
  await worldReady(page);
  await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'Альфа' }).click();
  await page.getByRole('link', { name: 'К карте' }).click();
  await page.waitForLoadState('networkidle');
  expect(data).toEqual([]);
  await page.locator('.world canvas:not(.map-drawing)').evaluate((canvas) => Object.assign(canvas, { marker: 'same' }));

  await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'История' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'scene');
  await expect(timeline(page)).toBeVisible();
  await expect.poll(() => data.length).toBeGreaterThan(0);

  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'map');
  await expect(page.locator('.scene-ui')).toHaveCount(0);
  await expect(page.locator('.scene-marker')).toHaveCount(0);
  expect(await page.locator('.world canvas:not(.map-drawing)').evaluate((c) => (c as unknown as { marker?: string }).marker)).toBe('same');
  expect(errors).toEqual([]);
});

test('the timeline is ordered and choosing a year shows the card and turns the globe', async ({ page }) => {
  await open(page);
  await expect(timeline(page).getByRole('button')).toHaveText(['753 до н. э.', '1453', '1961']);
  await expect(card(page)).toContainText('Основание Рима');

  await timeline(page).getByRole('button', { name: '1961' }).click();
  await expect(card(page).getByRole('heading')).toHaveText('Человек в космосе');
  await expect(marker(page, 1961)).toHaveAttribute('aria-pressed', 'true');
  // The place faces the camera: its marker is in the middle of the free area beside the card.
  const world = (await page.locator('.world').boundingBox())!;
  const cardBox = (await card(page).boundingBox())!;
  const middle = { x: (cardBox.x + cardBox.width + world.width) / 2, y: world.y + world.height / 2 };
  await expect
    .poll(async () => {
      const point = await center(page, 1961);
      return Math.hypot(point.x - middle.x, point.y - middle.y);
    })
    .toBeLessThan(40);
});

test('a point on the globe chooses its event', async ({ page }) => {
  await open(page);
  await settled(page, 1453);
  await marker(page, 1453).click();
  await expect(card(page).getByRole('heading')).toHaveText('Падение Константинополя');
});

test('zooming stops at both limits, by buttons and by wheel', async ({ page }) => {
  await open(page);
  const closer = page.getByRole('button', { name: 'Приблизить' });
  const farther = page.getByRole('button', { name: 'Отдалить' });
  await expect(farther).toBeDisabled();
  for (let i = 0; i < 20 && (await closer.isEnabled()); i++) await closer.click();
  await expect(closer).toBeDisabled();
  expect(await zoomLevel(page)).toBe(6);

  await page.mouse.move(700, 400);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, 600);
  await expect.poll(() => zoomLevel(page)).toBe(1);
});

test('dragging turns the globe', async ({ page }) => {
  await open(page);
  await settled(page, 753 * -1);
  const before = await center(page, -753);
  await page.mouse.move(800, 300);
  await page.mouse.down();
  await page.mouse.move(900, 320, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await center(page, -753)).x - before.x)).toBeGreaterThan(20);
});

test('the flat map keeps the chosen event', async ({ page }) => {
  await open(page);
  await timeline(page).getByRole('button', { name: '1961' }).click();
  await page.getByRole('button', { name: 'Плоская карта' }).click();
  await expect(page.locator('.scene-ui')).toHaveAttribute('data-projection', 'flat');
  await expect(card(page).getByRole('heading')).toHaveText('Человек в космосе');
  for (const year of [-753, 1453, 1961]) await expect(marker(page, year)).toBeInViewport();
  await expect(marker(page, 1961)).toHaveAttribute('aria-pressed', 'true');
  await settled(page, 1961);
  // East of Rome and north of it, as on any map.
  expect((await center(page, 1961)).x).toBeGreaterThan((await center(page, -753)).x);
  expect((await center(page, 1961)).y).toBeLessThan((await center(page, -753)).y);
});

test('modern borders are labelled as such and can be switched off', async ({ page }) => {
  await open(page);
  const borders = page.getByRole('checkbox', { name: 'Современные границы' });
  await expect(borders).toBeChecked();
  await borders.uncheck();
  await expect(borders).not.toBeChecked();
});

test('a change of theme keeps the chosen event', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page);
  await timeline(page).getByRole('button', { name: '1453' }).click();
  await page.getByRole('button', { name: 'Светлая тема' }).click();
  await expect(card(page).getByRole('heading')).toHaveText('Падение Константинополя');
});

test('the scene follows the language of the address', async ({ page }) => {
  await open(page, '/en/knowledge/history');
  await expect(card(page).getByRole('heading')).toHaveText('Founding of Rome');
  await expect(page.getByRole('group', { name: 'Events in time' }).getByRole('button').first()).toHaveText('753 BC');
});

test('leaving before the scene has arrived leaves no trace of it', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/ru/knowledge');
  await worldReady(page);
  await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'История' }).click();
  await expect(page).toHaveURL(/history$/);
  await page.goBack();
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'map');
  await expect(page.locator('.scene-ui')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Темы' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('when the data cannot be loaded the visitor is told and can go back', async ({ page }) => {
  await page.route('**/data/**', (route) => route.abort());
  await page.goto('/ru/knowledge/history');
  await expect(page.locator('.scene-card').getByRole('alert')).toContainText('Не удалось загрузить');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/\/ru\/knowledge$/);
  await expect(page.getByRole('navigation', { name: 'Темы' })).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a scene topic is a text with the events in order', async ({ page }) => {
    await page.goto('/ru/knowledge/history');
    const article = page.getByRole('article');
    await expect(article).toContainText('События во времени');
    await expect(article.getByRole('listitem')).toHaveText([/753 до н\. э\..*Основание Рима/, /1453.*Константинополя/, /1961.*космосе/]);
  });
});

async function turnGlobe(page: Page) {
  await page.mouse.move(800, 300);
  await page.mouse.down();
  await page.mouse.move(900, 320, { steps: 6 });
  await page.mouse.up();
}

test('after the globe was turned by hand the buttons still work', async ({ page }) => {
  await open(page);
  await page.locator('.world canvas:not(.map-drawing)').evaluate((canvas) => Object.assign(canvas, { marker: 'same' }));

  await turnGlobe(page);
  await page.getByRole('button', { name: 'Приблизить' }).click();
  expect(await zoomLevel(page)).toBeGreaterThan(1);
  await page.getByRole('button', { name: 'Отдалить' }).click();
  expect(await zoomLevel(page)).toBe(1);

  await turnGlobe(page);
  await timeline(page).getByRole('button', { name: '1961' }).click();
  await expect(card(page).getByRole('heading')).toHaveText('Человек в космосе');

  await turnGlobe(page);
  await page.getByRole('checkbox', { name: 'Современные границы' }).click();
  await expect(page.getByRole('checkbox', { name: 'Современные границы' })).not.toBeChecked();

  await turnGlobe(page);
  await page.getByRole('button', { name: 'Приблизить' }).focus();
  await page.keyboard.press('Enter');
  expect(await zoomLevel(page)).toBeGreaterThan(1);

  await turnGlobe(page);
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-view', 'map');
  // The same canvas: the link moved the camera, it did not reload the page.
  expect(await page.locator('.world canvas:not(.map-drawing)').evaluate((c) => (c as unknown as { marker?: string }).marker)).toBe('same');
});
