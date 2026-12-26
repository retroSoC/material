import { mkdtempSync, existsSync, readFileSync, unlinkSync, writeFileSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parse } from 'yaml';
import { expect, it, vi } from 'vitest';
import { registrySchema } from '../../schemas/intake';
import { collect } from '../../tools/intake/collect';
import { articleUrl, reader, type Read } from '../../tools/intake/http';
import { xmlItems, day } from '../../tools/intake/parse';
import { withState, emptyState, readState, runCollection } from '../../tools/intake/state';

const feeds = registrySchema.parse(parse(readFileSync('editorial/feeds.yaml', 'utf8')));
const [github, xs, tiny, low] = feeds;
const period = { since: '2026-01-01', until: '2026-12-25' };
const release = {
  id: 10,
  draft: false,
  prerelease: false,
  tag_name: 'v1',
  name: 'First',
  published_at: '2026-07-01T00:00:00Z',
  html_url: 'https://github.com/YosysHQ/yosys/releases/tag/v1',
  body: 'note',
};
const xml = (note = 'A') =>
  '<rss><channel><item><title>Community &amp; chips</title><pubDate>Sun, 01 Nov 2026 10:00:00 GMT</pubDate>' +
  '<guid>key-1</guid><link>https://lowrisc.org/news/test/</link><description><![CDATA[' +
  note +
  ']]></description></item></channel></rss>';
const fake =
  (text: string): Read =>
  async () => ({ text });
const options = { dryRun: false, now: '2026-12-25T08:00:00.000Z' };

it('rejects DTD, malformed XML, non-public routes, local dates and credential URLs', () => {
  expect(() => xmlItems('<!DOCTYPE rss><rss/>')).toThrow();
  expect(() => xmlItems('<rss>')).toThrow();
  for (const url of [
    '//other.example/news/x/',
    'https://a:b@tinytapeout.com/news/x/',
    '/news/../private',
    'http://tinytapeout.com/news/x/',
  ]) {
    expect(() => articleUrl(tiny, url)).toThrow();
  }
  expect(articleUrl(tiny, '/news/tt03.5-opens/?utm_campaign=demo')).toBe(
    'https://tinytapeout.com/news/tt03.5-opens/',
  );
  expect(() => day('2026-02-29')).toThrow();
  expect(() => day('2026-01-01T12:01:43')).toThrow();
});

it('paginates only the configured repository, excludes drafts and labels prereleases', async () => {
  const urls: string[] = [];
  const { rows } = await collect(github, period, async (url) => {
    urls.push(url);
    return urls.length === 1
      ? { text: JSON.stringify([{ draft: true }, release]), next: true }
      : {
          text: JSON.stringify([
            {
              ...release,
              id: 11,
              prerelease: true,
              published_at: '2025-01-01T00:00:00Z',
              updated_at: '2026-10-01T01:00:00Z',
            },
          ]),
        };
  });
  expect(urls).toEqual([1, 2].map((i) => github.url + '?per_page=100&page=' + i));
  expect(rows.map((r) => r.nativeId)).toEqual(['10', '11']);
  expect(rows[1]).toMatchObject({ published: '2025-01-01', updated: '2026-10-01', prerelease: true });
});

it('handles both RSS and Atom but separates a genuinely empty period from a broken feed', async () => {
  const atom =
    '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Note</title><id>a</id>' +
    '<link href="https://lowrisc.org/news/item/"/><updated>2026-11-12T08:30:00Z</updated></entry></feed>';
  expect((await collect(low, period, fake(atom))).rows[0]).toMatchObject({
    nativeId: 'a',
    updated: '2026-11-12',
  });
  expect((await collect(low, period, fake(xml()))).rows[0].title).toBe('Community & chips');
  await expect(collect(low, period, fake('<rss><channel/></rss>'))).rejects.toThrow('Empty');
  const run = await runCollection(
    [low],
    { ...period, until: '2026-01-02' },
    fake(xml()),
    emptyState(),
    () => {},
    options,
  );
  expect(run.sources[0].result).toBe('empty');
});

it('uses a unique blog link and treats an update as distinct from publication', async () => {
  if (xs.adapter !== 'xiangshan') throw Error();
  const entry = (date: string) =>
    '<rss><channel><item><title>双周报</title><pubDate>' + date + '</pubDate></item></channel></rss>';
  const article =
    '<article class="md-post"><time datetime="2026-12-10"></time><h2><a href="2026/12/10/abc/">双周报</a></h2></article>';
  const read =
    (html: string): Read =>
    async (url) => ({ text: url === xs.index ? html : entry(url === xs.url ? '2026-12-10' : '2026-12-11') });
  const one = await collect(xs, period, read(article));
  expect(one.rows).toHaveLength(1);
  expect(one.rows[0]).toMatchObject({
    published: '2026-12-10',
    updated: '2026-12-11',
    url: xs.index + '2026/12/10/abc/',
  });
  expect((await collect(xs, period, read(article.repeat(2)))).holds).toHaveLength(1);
  expect((await collect(xs, period, read(article.replace('双周报', '别的文章')))).rows).toEqual([]);
});

it('follows only in-window site entries and checks the date on the actual article', async () => {
  const listing =
    '<div id="news-entries"><a href="/news/run/"><div class="news-entry"><p class="news-metadata">Team • 1 May 2026</p></div></a></div>';
  const detail =
    '<div id="body-inner"><h1>Report</h1><div class="news-published-info">Team • 1 May 2026</div><div class="news-content">Hello</div></div>';
  const net =
    (body: string): Read =>
    async (url) => ({ text: url === tiny.url ? listing : body });
  expect((await collect(tiny, period, net(detail))).rows).toHaveLength(1);
  await expect(collect(tiny, period, net(detail.replace('1 May', '2 May')))).rejects.toThrow('disagree');
  await expect(collect(tiny, period, fake('<html/>'))).rejects.toThrow('Missing HTML');
});

it('honours rate limits and bounds retries for transient failures', async () => {
  const wait = vi.fn(async () => {});
  const limited = vi.fn(async () => new Response(null, { status: 429, headers: { 'Retry-After': '30' } }));
  await expect(reader(limited, wait)(low.url)).rejects.toThrow('429 Retry-After 30');
  expect(limited).toHaveBeenCalledTimes(1);
  const retry = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response('done'));
  expect((await reader(retry, wait)(low.url)).text).toBe('done');
  expect(retry).toHaveBeenCalledTimes(2);
});

it('commits per source, isolates errors, pauses a failing feed and resumes without duplicate inserts', async () => {
  const state = emptyState();
  const save = vi.fn();
  const read: Read = async (url) => ({ text: url === low.url ? xml() : 'bad' });
  const run = () => runCollection([github, low], period, read, state, save, options);
  expect((await run()).sources.map((s) => s.result)).toEqual(['failed', 'ok']);
  expect(save).toHaveBeenCalledTimes(2);
  expect(state.sources[github.id].through).toBeUndefined();
  expect((await run()).sources[1].added).toBe(0);
  await run();
  expect((await run()).sources[0].result).toBe('paused');
  const recovered = await runCollection([github], period, fake(JSON.stringify([release])), state, save, {
    ...options,
    resume: true,
  });
  expect(recovered.sources[0].added).toBe(1);
  expect(state.sources[github.id].failures).toBe(0);
});

it('persists no bodies, retains rejections, detects same-URL edits and never reuses validators across windows', async () => {
  const state = emptyState();
  const run = (read: Read) => runCollection([low], period, read, state, () => {}, options);
  await run(async () => ({ text: xml('private raw text'), etag: 'a' }));
  const item = Object.values(state.candidates)[0];
  expect(JSON.stringify(state)).not.toContain('private raw text');
  item.status = 'rejected';
  const seen = await run(async (_, etag) => {
    expect(etag).toBe('a');
    return { text: '', unchanged: true };
  });
  expect(seen.sources[0].result).toBe('unchanged');
  const next = await runCollection(
    [low],
    { ...period, since: '2026-02-01' },
    async (_, tag) => {
      expect(tag).toBeUndefined();
      return { text: xml('B') };
    },
    state,
    () => {},
    options,
  );
  expect(next.sources[0].revised).toBe(1);
  expect(item.revisions).toHaveLength(2);
  expect(item.status).toBe('rejected');
});

it('recovers a committed source after interruption and leaves no files in dry-run', async () => {
  const parent = mkdtempSync(join(tmpdir(), 'material-state-'));
  const root = join(parent, 'pilot');
  await withState(root, true, async (s, save) => runCollection([low], period, fake(xml()), s, save, options));
  expect(existsSync(root)).toBe(false);
  await expect(
    withState(root, false, async (s, save) => {
      await runCollection([low], period, fake(xml()), s, save, options);
      throw Error('interruption');
    }),
  ).rejects.toThrow('interruption');
  expect(readState(root).sources[low.id].through).toBe(period.until);
  expect(existsSync(join(root, 'writer.lock'))).toBe(false);
  writeFileSync(join(root, 'writer.lock'), 'other');
  await expect(withState(root, false, async () => {})).rejects.toThrow();
  unlinkSync(join(root, 'writer.lock'));
  unlinkSync(join(root, 'state.json'));
  rmdirSync(root);
  rmdirSync(parent);
});

it('validates local calendar fields before converting timestamps to UTC', async () => {
  for (const bad of ['2026-02-30T00:00:00Z', '31 Feb 2026 00:00:00 GMT', '03/04/2026 00:00 GMT']) {
    expect(() => day(bad)).toThrow();
    const state = emptyState();
    const run = await runCollection(
      [low],
      period,
      fake(xml().replace('Sun, 01 Nov 2026 10:00:00 GMT', bad)),
      state,
      () => {},
      options,
    );
    expect(run.sources[0].result).toBe('failed');
    expect(state.sources[low.id].through).toBeUndefined();
  }
  expect(day('01 Jan 2026 00:15:00 +0100')).toBe('2025-12-31');
});

it('never clears same-title items with a different GUID', async () => {
  const state = emptyState();
  const item = xml().split('<channel>')[1].split('</channel>')[0];
  const missing = item.replace(/<link>.*?<\/link>/, '').replace('key-1', 'key-2');
  const run = (body: string) =>
    runCollection(
      [low],
      period,
      fake('<rss><channel>' + body + '</channel></rss>'),
      state,
      () => {},
      options,
    );
  await run(item + missing);
  await run(item);
  expect(state.holds).toHaveLength(1);
  await run(item.replace('key-1', 'key-2'));
  expect(state.holds).toHaveLength(0);
});

it('does not retain source text in parser errors', async () => {
  const state = emptyState();
  await runCollection([github], period, fake('NOT_PRIVATE_RAW_BODY marker'), state, () => {}, options);
  expect(state.runs[0].sources[0].result).toBe('failed');
  expect(JSON.stringify(state)).not.toContain('PRIVATE_RAW_BODY');
});

it('keeps same-day title collisions on different pages for human review', async () => {
  if (xs.adapter !== 'xiangshan') throw Error();
  const feed = '<rss><channel><item><title>Note</title><pubDate>2026-05-01</pubDate></item></channel></rss>';
  const article = (slug: string) =>
    '<article class="md-post"><time datetime="2026-05-01"></time><h2><a href="/zh-cn/latest/blog/2026/05/01/' +
    slug +
    '/">Note</a></h2></article>';
  const batch = await collect(xs, period, async (url) => ({
    text:
      url === xs.index
        ? article('a') + '<a href="page/2/">2</a>'
        : url.endsWith('page/2/')
          ? article('b')
          : feed,
  }));
  expect(batch.rows).toHaveLength(0);
  expect(batch.holds).toHaveLength(1);
});
