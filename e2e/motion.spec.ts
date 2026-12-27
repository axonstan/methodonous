import { expect, type Page, test } from '@playwright/test';
import { worldReady } from './helpers';

/** Counts map frames and WebGL draw calls, to see whether the world is being drawn. */
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    const counter = window as unknown as { draws: number };
    counter.draws = 0;
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.classList.contains('map-drawing')) counter.draws++;
      clear.apply(this, args);
    };
    for (const name of ['drawArrays', 'drawElements'] as const) {
      const original = WebGL2RenderingContext.prototype[name] as (...args: unknown[]) => void;
      WebGL2RenderingContext.prototype[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        counter.draws++;
        original.apply(this, args);
      } as never;
    }
  });
}

async function drawsDuring(page: Page, ms: number) {
  const read = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
  const before = await read();
  await page.waitForTimeout(ms);
  return (await read()) - before;
}

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the home scene stands still', async ({ page }) => {
    await page.goto('/ru');
    await worldReady(page);
    await page.waitForTimeout(500);
    const first = await page.locator('.world canvas:not(.map-drawing)').screenshot();
    await page.waitForTimeout(700);
    expect((await page.locator('.world canvas:not(.map-drawing)').screenshot()).equals(first)).toBe(true);
  });

  test('a topic opens without a camera flight', async ({ page }) => {
    await page.goto('/ru/knowledge');
    await worldReady(page);
    await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'Альфа' }).click();
    await expect(page.locator('.world')).toHaveAttribute('data-focus', 'alpha');
    await page.waitForTimeout(100);
    const label = page.locator('.world-label[data-slug="alpha"]');
    const soon = (await label.boundingBox())!;
    await page.waitForTimeout(900);
    const later = (await label.boundingBox())!;
    expect(Math.hypot(later.x - soon.x, later.y - soon.y)).toBeLessThan(1);
  });
});

test('nothing is drawn under a full screen article or in a background tab', async ({ page }) => {
  await countDraws(page);
  await page.goto('/ru/knowledge');
  await worldReady(page);
  expect(await drawsDuring(page, 500)).toBeGreaterThan(0);

  await page.getByRole('navigation', { name: 'Темы' }).getByRole('link', { name: 'Альфа' }).click();
  await page.getByRole('button', { name: 'Развернуть' }).click();
  await page.waitForTimeout(200);
  expect(await drawsDuring(page, 700)).toBe(0);
  await page.getByRole('button', { name: 'Свернуть' }).click();
  expect(await drawsDuring(page, 700)).toBeGreaterThan(0);

  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await setHidden(true);
  await page.waitForTimeout(200);
  expect(await drawsDuring(page, 700)).toBe(0);
  await setHidden(false);
  expect(await drawsDuring(page, 700)).toBeGreaterThan(0);
});
