// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { formatter } from '@/viz/stats/format';
import { makeScale } from '@/viz/stats/plot';
import { Plot, Readout, Segmented, Slider, XAxis } from '@/viz/stats/ui';

afterEach(cleanup);

test('slider reports a number and shows the formatted value', () => {
  const onChange = vi.fn();
  render(<Slider label="Шаг" value={0.5} min={0} max={1} step={0.1} onChange={onChange} format={(v) => `h = ${v}`} />);
  const input = screen.getByLabelText(/Шаг/) as HTMLInputElement;
  fireEvent.change(input, { target: { value: '0.7' } });
  expect(onChange).toHaveBeenCalledWith(0.7);
  expect(screen.getByText('h = 0.5')).toBeTruthy();
});

test('segmented control marks the chosen option and reports a click', () => {
  const onChange = vi.fn();
  render(
    <Segmented
      label="Источник"
      value="b"
      options={[
        ['a', 'Первый'],
        ['b', 'Второй'],
      ]}
      onChange={onChange}
    />,
  );
  expect(screen.getByRole('button', { name: 'Второй' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Первый' }));
  expect(onChange).toHaveBeenCalledWith('a');
});

test('readout lists every row, and the chart is a labelled image that is not mirrored', () => {
  const scale = makeScale({ x: [0, 1], y: [0, 1] });
  const { container } = render(
    <>
      <Readout rows={[['F(x)', '0,50'], ['1 − F(x)', '0,50']]} />
      <Plot scale={scale} label="График функции">
        <XAxis scale={scale} ticks={[0, 1]} />
      </Plot>
    </>,
  );
  expect(screen.getAllByRole('term').length).toBe(2);
  const svg = screen.getByRole('img', { name: 'График функции' });
  expect(svg.getAttribute('direction')).toBe('ltr');
  expect(container.querySelectorAll('.tick').length).toBe(2);
});

test('formatter writes numbers with the decimal sign of the language', () => {
  expect(formatter('ru').num(0.5, 2)).toBe('0,50');
  expect(formatter('en').num(0.5, 2)).toBe('0.50');
  expect(formatter('ru').pct(0.1019, 1)).toBe('10,2%');
});
