import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { read } from '../../tools/editorial/batch';
import { registry } from '../../tools/intake/registry';
import { candidateSchema, observationSchema, windowSchema } from '../../schemas/intake';

const feeds = parse(read('editorial/feeds.yaml'));
const ids = [
  'yosys',
  'xiangshan',
  'lowrisc',
  'tiny-platform',
  'risc-v',
  'fossi',
  'ecos',
  'librelane',
  'siliconcompiler',
];

it('declares ten registered feeds with bounded endpoints and valid entities', () => {
  expect(registry(feeds, ids)).toHaveLength(10);
  expect(() => registry([...feeds, feeds[0]], ids)).toThrow('Duplicate id');
  expect(() => registry([{ ...feeds[0], id: 'new-name' }, feeds[0]], ids)).toThrow('Duplicate url');
  expect(() => registry(feeds, [])).toThrow('unknown published entity');
  for (const url of ['http://localhost', 'https://example.org/', feeds[0].url + '?token=secret']) {
    expect(() => registry([{ ...feeds[0], url }], ids)).toThrow();
  }
});

it('requires evidence and preserves the difference between publication and update', () => {
  const item = {
    feed: 'tiny-news',
    nativeId: 'one',
    title: 'Workshop',
    url: 'https://tinytapeout.com/news/demo/',
    language: 'en',
    fingerprint: 'a'.repeat(64),
    updated: '2026-12-21',
  };
  expect(observationSchema.parse(item).published).toBeUndefined();
  for (const patch of [
    { url: undefined },
    { url: 'https://user:pass@example.org/' },
    { updated: undefined },
    { published: '2026-02-30' },
    { body: 'not for retention' },
  ]) {
    expect(observationSchema.safeParse({ ...item, ...patch }).success).toBe(false);
  }
  expect(windowSchema.safeParse({ since: '2026-12-12', until: '2026-12-11' }).success).toBe(false);
  const candidate = {
    id: 'a'.repeat(64),
    feed: 'tiny-news',
    firstSeen: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    status: 'pending',
    revisions: [item],
  };
  expect(candidateSchema.parse(candidate).status).toBe('pending');
  expect(candidateSchema.safeParse({ ...candidate, status: 'published' }).success).toBe(false);
});
