import { expect, it } from 'vitest';
import { pickExisting, verifyScope } from '../../tools/intake/pr';
it('checks both the exact files and generated contents', () => {
  const files = { 'data/news.yaml': '- id: test\n' };
  const paths = Object.keys(files);
  expect(() => verifyScope(paths, files, () => '- id: test\r\n')).not.toThrow();
  expect(() =>
    verifyScope([...paths, 'editorial/reviews/forged.json'], files, () => files['data/news.yaml']),
  ).toThrow();
  expect(() => verifyScope(paths, files, () => '- id: stale\n')).toThrow();
});
it('reuses only the current open PR and cannot revive a completed handoff', () => {
  const pr = {
    number: 1,
    state: 'OPEN',
    baseRefName: 'main',
    headRefOid: 'current',
    url: 'https://example.org/1',
  };
  expect(pickExisting([], pr.headRefOid)).toBeUndefined();
  expect(pickExisting([pr], pr.headRefOid)).toBe(pr.url);
  for (const other of [
    { state: 'CLOSED' },
    { state: 'MERGED' },
    { baseRefName: 'dev' },
    { headRefOid: 'previous' },
  ])
    expect(() => pickExisting([{ ...pr, ...other }], pr.headRefOid)).toThrow();
});
