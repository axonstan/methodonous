// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { VizBoundary } from '@/viz/VizBoundary';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Broken(): never {
  throw new Error('boom');
}

test('a broken visualization shows a message and leaves the rest of the page alone', () => {
  // React reports caught errors to the console; that noise is expected here.
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(
    <article>
      <p>Текст статьи.</p>
      <VizBoundary message="Визуализация сломалась.">
        <Broken />
      </VizBoundary>
      <VizBoundary message="Визуализация сломалась.">
        <p>Соседняя работает.</p>
      </VizBoundary>
    </article>,
  );
  expect(screen.getByRole('alert').textContent).toBe('Визуализация сломалась.');
  expect(screen.getByText('Текст статьи.')).toBeTruthy();
  expect(screen.getByText('Соседняя работает.')).toBeTruthy();
});
