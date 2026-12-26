import { expect, it } from 'vitest';
import { pickExisting, verifyScope, verifyAppend } from '../../tools/intake/pr';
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

it('requires new receipts and a consecutive append to the actual base', () => {
  const base = { sequence: 63, id: 'base' };
  const rows = ['data/sources.yaml', 'data/news.yaml', 'data/events.yaml', 'editorial/batches.yaml'].map(
    (name) => 'M\t' + name,
  );
  const added = ['A\teditorial/history/000064.json', 'A\teditorial/reviews/item.json'];
  const next = { sequence: 64, previous: base.id };
  expect(() => verifyAppend(rows, base, undefined, 'item')).not.toThrow();
  expect(() => verifyAppend([...rows, ...added], base, next, 'item')).not.toThrow();
  for (const paths of [
    [added[0].replace('A', 'M'), added[1]],
    [added[0], added[1].replace('A', 'M')],
    ['M\teditorial/history/000063.json', added[1]],
    [added[0]],
    [],
  ]) {
    expect(() => verifyAppend([...rows, ...paths], base, next, 'item')).toThrow();
  }
  expect(() => verifyAppend([...rows, ...added], base, { ...next, sequence: 63 }, 'item')).toThrow('extend');
  expect(() => verifyAppend([...rows, ...added], base, { ...next, previous: 'stale' }, 'item')).toThrow(
    'extend',
  );
});
