import { expect, test } from 'vitest';
import config from '../../next.config';

test('configura cabeçalhos de segurança', async () => {
  const [rule] = await config.headers!();
  expect(rule.headers).toContainEqual({ key: 'X-Frame-Options', value: 'DENY' });
});
