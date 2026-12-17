import { expect, test } from 'vitest';
import { SITE_NAME } from '@/config/site';

test('the site is called methodonous', () => {
  expect(SITE_NAME).toBe('methodonous');
});
