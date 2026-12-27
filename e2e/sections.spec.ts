import { expect, test, type Page } from '@playwright/test';
import { watchErrors, worldReady } from './helpers';

const tree = (page: Page) => page.getByRole('navigation', { name: 'Темы' });
const label = (page: Page, slug: string) => page.locator(`.world-label[data-slug="${slug}"]`);
const node = (page: Page, slug: string) => page.locator(`.world-node[data-slug="${slug}"]`);
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function openMap(page: Page, address = '/ru/knowledge') {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await page.goto(address))?.status()).toBe(200);
  await worldReady(page);
}

test('contents stay available beside a leaf article and the graph controls work with the tree hidden', async ({ page }) => {
  await openMap(page, '/ru/knowledge?e=sec');
  const contents = page.locator('.contents-toggle');
  await expect(page.getByRole('heading', { name: 'Содержание' })).toBeVisible();
  await expect(contents).toHaveAttribute('aria-expanded', 'true');
  await tree(page).getByRole('link', { name: 'Эпсилон' }).click();
  await expect(tree(page).locator('[aria-current="page"]')).toHaveText('Эпсилон');
  const panels = page.locator('.map-panel, .article-frame');
  const widths = await panels.evaluateAll((items) => items.map((item) => item.clientWidth));
  expect(widths[0]).toBe(widths[1]);
  await expect(tree(page).locator('.topic-list').first()).toHaveCSS('font-size', '17px');
  await expect(page.getByRole('article')).toHaveCSS('font-size', '17px');
  await button(page, 'Скрыть содержание').click();
  await expect(tree(page)).toBeHidden();
  await expect(page.getByRole('article')).toBeVisible();
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(contents).toHaveAttribute('aria-expanded', 'false');
  await button(page, 'Раскрыть всё').click();
  await button(page, '3D').click();
  await expect(node(page, 'delta')).toBeVisible();
  await button(page, 'Показать содержание').click();
  await expect(tree(page).locator('li')).toHaveCount(11);
});

test('independent branches, history, mode, distance and language', async ({ page }) => {
  const errors = watchErrors(page);
  await openMap(page);
  await expect(button(page, '2D')).toHaveAttribute('aria-pressed', 'true');
  await expect(node(page, 'epsilon')).toHaveCount(0);
  await node(page, 'sec').click();
  await expect(node(page, 'sec')).toBeVisible();
  await expect(node(page, 'epsilon')).toBeVisible();
  await button(page, 'Подраздел').press('Enter');
  await button(page, 'Ветка').click();
  await expect(node(page, 'delta')).toBeVisible();
  await button(page, 'Раздел').press('Space');
  await expect(node(page, 'delta')).toHaveCount(0);
  await expect(node(page, 'second-child')).toBeVisible();
  await button(page, 'Раздел').click();
  await expect(node(page, 'delta')).toHaveCount(0);
  await button(page, '3D').click();
  await page.getByRole('slider').press('End');
  await expect(page).toHaveURL(/knowledge\?e=sec&e=second&m=3d&s=5$/);
  await page.goBack();
  await expect(page).toHaveURL(/knowledge\?e=sec&e=second$/);
  await page.goBack();
  await expect(node(page, 'epsilon')).toHaveCount(0);
  await page.goForward();
  await page.goForward();
  await expect(page.getByRole('slider')).toHaveValue('5');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/en\/knowledge\?e=sec&e=second&m=3d&s=5$/);
  await expect(node(page, 'epsilon')).toBeVisible();
  await expect(node(page, 'second-child')).toBeVisible();
  await expect(button(page, '3D')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('legacy links replace their entry with an expanded tree', async ({ page }) => {
  for (const address of ['/ru/knowledge/sub/map', '/ru/knowledge/sub/map/']) {
    await openMap(page, address);
    await expect(page).toHaveURL(/knowledge\?e=sec&e=sub$/);
    for (const slug of ['sec', 'sub', 'delta']) await expect(node(page, slug)).toBeVisible();
  }
  await openMap(page, '/ru/all-topics');
  await expect(page).toHaveURL(/knowledge\?e=\*$/);
  await expect(page.locator('.world-node')).toHaveCount(11);
  await tree(page).getByRole('link', { name: 'Дельта' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-map', 'sec sub second');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/knowledge\?e=\*$/);
  await page.goBack();
  await expect(page).toHaveURL(/delta\?e=\*$/);
  await page.goBack();
  await expect(page).toHaveURL(/knowledge\?e=\*$/);
});

test('a direct article and a cross-branch link reveal ancestors and preserve previous branches', async ({ page }) => {
  await page.goto('/ru/knowledge/epsilon');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/knowledge\?e=sec$/);
  await openMap(page, '/ru/knowledge?e=second&m=3d&s=4');
  await tree(page).getByRole('link', { name: 'Тема ветки' }).click();
  await page.getByRole('article').getByRole('link', { name: 'дельту' }).click();
  await expect(page.locator('.world')).toHaveAttribute('data-focus', 'delta');
  await expect(page.locator('.world')).toHaveAttribute('data-map', 'sec sub second');
  await page.getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/knowledge\?e=\*&m=3d&s=4$/);
});

test('captions open articles while section nodes toggle children, including scenes', async ({ page }) => {
  await openMap(page);
  await label(page, 'sec').click();
  await expect(page.getByRole('article')).toContainText('Обзор раздела');
  await page.goBack();
  await expect(node(page, 'sub')).toHaveCount(0);
  await node(page, 'sec').click();
  await node(page, 'sub').click();
  await expect(node(page, 'delta')).toBeVisible();
  await expect(page.locator('.scene-ui')).toHaveCount(0);
  await tree(page).getByRole('link', { name: 'Статья раздела: Подраздел' }).press('Enter');
  await expect(page.locator('.scene-ui[data-ready]')).toBeAttached();
  await page.locator('.scene-ui').getByRole('link', { name: 'К карте' }).click();
  await expect(page).toHaveURL(/knowledge\?e=sec&e=sub$/);
});

test('untranslated groups expand and their article opens the translation notice', async ({ page }) => {
  await openMap(page, '/he/knowledge');
  await node(page, 'sec').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await label(page, 'sec').click();
  await expect(page.getByRole('dialog')).toContainText('אין תרגום');
  await expect(page).toHaveURL(/knowledge\?e=sec$/);
});

for (const width of [360, 1280]) {
  test.describe('viewport ' + width, () => {
    test.use({ viewport: { width, height: 740 }, hasTouch: true });
    for (const mode of ['2D', '3D']) {
      test(mode + ' full tree, touch, collisions, drag and list access', async ({ page }) => {
        await openMap(page);
        await button(page, mode).tap();
        await button(page, 'Раскрыть всё').tap();
        await expect(page.locator('.world-node')).toHaveCount(11);
        if (width === 360) {
          await expect(tree(page)).toBeHidden();
          const toggle = page.locator('.stage > .contents-toggle');
          await expect(toggle).toBeInViewport({ ratio: 1 });
          const bounds = (await toggle.boundingBox())!;
          expect(bounds.y + bounds.height).toBe(724);
          const groups = await page.locator('.map-group').evaluateAll((items) =>
            items.map((item) => item.getBoundingClientRect().toJSON()),
          );
          for (const [upper, lower] of [[groups[0], groups[1]], [groups[2], groups[3]]]) {
            expect(upper.width).toBe(lower.width);
            expect(upper.height).toBe(lower.height);
            expect(upper.bottom).toBeLessThanOrEqual(lower.top);
          }
          expect(groups[0].right).toBeLessThanOrEqual(groups[2].left);
          expect(groups[2].right).toBeLessThanOrEqual(width);
        }
        await page.waitForTimeout(300);
        const boxes = await page
          .locator('.world-label:visible')
          .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));
        expect(boxes.length).toBeGreaterThan(0);
        for (const [i, a] of boxes.entries()) {
          for (const b of boxes.slice(i + 1)) {
            expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
          }
        }
        const target = node(page, 'sec');
        const rect = (await target.boundingBox())!;
        const x = rect.x + rect.width / 2,
          y = rect.y + rect.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 42, y + 32, { steps: 5 });
        await page.mouse.up();
        await expect(page.locator('.world-node')).toHaveCount(11);
        await expect.poll(async () => (await target.boundingBox())!.x).not.toBe(rect.x);
        if (width === 360) {
          await button(page, 'Показать содержание').tap();
          await expect(tree(page)).toBeVisible();
        }
        await expect(tree(page).locator('li')).toHaveCount(11);
        await tree(page).getByRole('link', { name: 'Дельта' }).tap();
        await expect(page.getByRole('article')).toContainText('Тема внутри');
        if (width === 360) {
          await expect(tree(page)).toBeHidden();
          await button(page, 'Показать содержание').tap();
          await expect(tree(page).locator('[aria-current="page"]')).toHaveText('Дельта');
          await button(page, 'Скрыть содержание').tap();
        }
        await page.goBack();
        await button(page, 'Свернуть всё').tap();
        await expect(node(page, 'delta')).toHaveCount(0);
        await expect(node(page, 'sec')).toBeVisible();
      });
    }
  });
}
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
