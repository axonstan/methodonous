// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import derivative from '@/viz/derivative/messages/ru.json';
import { VizSlot } from '@/viz/VizSlot';

afterEach(cleanup);

const texts = { loading: 'Загрузка', note: 'Заметка', failed: 'Сбой', reset: 'Сбросить' };

const slot = () => <VizSlot id="derivative" labels={derivative} locale="ru" texts={texts} />;

/** The slope readout of the tangent: it follows the slider "Точка". */
const tangent = (figure: HTMLElement) => figure.querySelector('[data-slope="tangent"]')!.textContent;
const point = (figure: HTMLElement) => within(figure).getByLabelText(/Точка/) as HTMLInputElement;

test('reset button stands in the caption row and brings the visualization back to its start', async () => {
  render(slot());
  const figure = (await screen.findByRole('figure')) as HTMLElement;
  const start = await ready(figure);

  fireEvent.change(point(figure), { target: { value: '3' } });
  expect(tangent(figure)).not.toBe(start);

  const head = figure.querySelector('figcaption')!.parentElement as HTMLElement;
  fireEvent.click(within(head).getByRole('button', { name: 'Сбросить' }));
  expect(tangent(figure)).toBe(start);
  expect(point(figure).value).toBe('1');
});

test('resetting one visualization leaves the other one as it was', async () => {
  render(
    <>
      {slot()}
      {slot()}
    </>,
  );
  const [first, second] = (await screen.findAllByRole('figure')) as HTMLElement[];
  await ready(first);
  await ready(second);

  fireEvent.change(point(first), { target: { value: '3' } });
  fireEvent.change(point(second), { target: { value: '-2' } });
  fireEvent.click(within(first).getByRole('button', { name: 'Сбросить' }));

  expect(point(first).value).toBe('1');
  expect(point(second).value).toBe('-2');
});

async function ready(figure: HTMLElement) {
  await within(figure).findByLabelText(/Точка/);
  return tangent(figure);
}
