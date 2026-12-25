import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { fixture } from './editorial-fixture';
import { candidates } from '../tools/editorial/review';
import { channels } from '../site/src/lib/subscriptions';
import { issue, replay } from '../tools/editorial/history';
import { publicFiles, csvCell, siteAddress } from '../tools/editorial/distribution';

// Build two independently reviewed editions from a full copy of the growing archive.
test('exports preserve evidence and per-batch revisions across releases', { timeout: 30_000 }, () => {
  const f = fixture();
  try {
    f.decide('tt01');
    const first = issue(undefined, candidates(f.root, f.state(), ['tt01'], 'Initial'), '2026-01-02T00:00:00Z');
    const before = replay([first]);
    f.decide('yanqihu', 'approve', before);
    const second = issue(first, candidates(f.root, before, ['yanqihu'], 'Next'), '2026-01-03T00:00:00Z');
    const edition = replay([first, second]);
    const out = f.path('out');
    const read = (file: string) => readFileSync(join(out, file), 'utf8');
    const load = (file: string) => JSON.parse(read(file));
    publicFiles(out, edition, ['zh/', 'en/'], [first, second]);
    expect(load('manifest.json')).toMatchObject({
      revision: 2,
      totals: { pages: 2, entities: 2, events: 4, news: 2 },
    });
    const archive = load('api/v1/archive.json');
    expect(archive.versions['tt01-opens']).toEqual({ revision: 1, updatedAt: first.createdAt });
    expect(archive.versions.xiangshan.revision).toBe(2);
    const evidence = 'https://tinytapeout.com/news/tt01-launch/';
    for (const group of ['entities', 'events']) {
      const stem = 'api/v1/' + group;
      const rows = load(stem + '.json').items;
      expect(
        read(stem + '.jsonl')
          .trim()
          .split('\n')
          .map((s) => JSON.parse(s)),
      ).toEqual(rows);
      expect(rows.some((item: { sourceUrls: string[] }) => item.sourceUrls.includes(evidence))).toBe(true);
      expect(read(stem + '.csv')).toContain(evidence);
      expect(read(stem + '.csv')).toContain(first.createdAt);
    }
    for (const lang of ['zh', 'en']) {
      const prefix = lang + '/feeds/project/tiny-tapeout/';
      const news = load(prefix + 'feed.json');
      expect(news.items).toHaveLength(1);
      expect(news.items[0]).toMatchObject({
        external_url: evidence,
        date_modified: first.createdAt,
        _archive: { id: 'tt01-on-mpw7', events: ['tt01-opens', 'tt01-closes'], sourceDate: '2022-09-04' },
      });
      expect(news.items[0].url).toBe(siteAddress().site + lang + '/news/tt01-on-mpw7/');
      expect(load(lang + '/feeds/topic/pdk/feed.json').items).toEqual(news.items);
      expect(read(prefix + 'feed.xml').match(/<guid /g)).toHaveLength(1);
      expect(read(prefix + 'atom.xml').match(/<entry>/g)).toHaveLength(1);
      expect(read(lang + '/sitemap.xml').match(/<loc>/g)).toHaveLength(1);
      expect(read(lang + '/sitemap.xml').match(/hreflang=/g)).toHaveLength(2);
    }
  } finally {
    f.cleanup();
  }
});

test('partial editions only link to news filters with matching reports', () => {
  const f = fixture();
  try {
    const { data } = f.snapshot('shuttles');
    expect(data.events.some((event) => event.topics?.includes('community'))).toBe(true);
    for (const language of ['zh', 'en'] as const) {
      const list = channels(data, language);
      expect(list.some((scope) => scope.id === 'community')).toBe(false);
      expect(list.some((scope) => scope.id === 'tiny-platform')).toBe(true);
      expect(list.every((scope) => scope.reports.length > 0)).toBe(true);
    }
  } finally {
    f.cleanup();
  }
});

test('spreadsheet output escapes quotes, line breaks and formula prefixes', () => {
  expect(csvCell('项目,\n"one"')).toBe('"项目,\n""one"""');
  for (const input of ['=1', '+1', '-1', '  @a', '\tfoo', '\nbar'])
    expect(csvCell(input)).toBe('"' + "'" + input + '"');
});
