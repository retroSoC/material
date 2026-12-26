import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { registrySchema } from '../../schemas/intake';
import { pilot, selectFeeds, tick } from '../../tools/intake/operations';
import { readState, saveState } from '../../tools/intake/state';
import type { Read } from '../../tools/intake/http';

const feeds = registrySchema.parse(parse(readFileSync('editorial/feeds.yaml', 'utf8')));
it('limits a cold start, same-day overlap and replay to the requested scope', async () => {
  const [gh, xs, tiny, low] = selectFeeds(feeds, 'pilot');
  if (xs.adapter !== 'xiangshan') throw Error('Fixture registry changed');
  for (const bad of ['', ' ', 'unknown', gh.id + ',', gh.id + ',' + gh.id])
    expect(() => selectFeeds(feeds, bad)).toThrow();
  expect(() => selectFeeds([{ ...gh, enabled: false }], gh.id)).toThrow();
  const urls: string[] = [];
  const read: Read = async (url) => {
    urls.push(url);
    if (url.startsWith(gh.url + '?'))
      return {
        text: JSON.stringify([
          {
            draft: false,
            prerelease: false,
            id: 1,
            name: 'Yosys v1.0',
            tag_name: 'v1.0',
            published_at: '2026-05-01T00:00:00Z',
            html_url: 'https://github.com/YosysHQ/yosys/releases/tag/v1.0',
            body: 'Test',
          },
        ]),
      };
    if ([xs.url, xs.updates, low.url].some((s) => s === url))
      return {
        text:
          '<rss><channel><item><title>Example</title><pubDate>2026-05-01</pubDate>' +
          '<link>https://lowrisc.org/news/example/</link></item></channel></rss>',
      };
    if (url === xs.index)
      return {
        text: '<article class="md-post"><time datetime="2026-05-01"></time><h2><a href="2026/05/01/example/">Example</a></h2></article>',
      };
    if (url === tiny.url)
      return {
        text: '<div id="news-entries"><a href="/news/run/"><div class="news-entry"><p class="news-metadata">Team • 1 May 2026</p></div></a></div>',
      };
    if (url === tiny.url + 'run/')
      return {
        text: '<div id="body-inner"><h1>Example</h1><div class="news-published-info">Team • 1 May 2026</div><div class="news-content">Test</div></div>',
      };
    throw Error('Unexpected request');
  };
  const dir = mkdtempSync(join(tmpdir(), 'pilot-'));
  const run = (day: number, execute: boolean, scope = 'pilot') =>
    tick(dir, feeds, read, new Date(Date.UTC(2026, 4, day, 1)), execute, scope, 'drill');
  try {
    const view = (await run(1, false)).summary;
    expect(view.runnable).toEqual(pilot);
    expect(view.excluded).toHaveLength(6);
    expect(urls).toHaveLength(0);
    expect(existsSync(join(dir, 'state.json'))).toBe(false);
    const first = await run(1, true);
    expect(first.summary).toEqual(view);
    expect(first.run?.sources.map((s) => s.added)).toEqual([1, 1, 1, 1]);
    expect(Object.keys(readState(dir).sources)).toEqual(pilot);
    expect((await run(1, true, gh.id)).run).toBeUndefined();
    expect(urls).toHaveLength(7);
    const state = readState(dir);
    for (const id of view.excluded) state.sources[id] = { failures: 1, through: '2025-01-01' };
    saveState(dir, state);
    const replay = await run(2, true);
    expect(replay.run?.sources.every((s) => !s.added && !s.revised && s.result === 'ok')).toBe(true);
    const after = readState(dir);
    for (const id of view.excluded) expect(after.sources[id]).toEqual(state.sources[id]);
    const days = JSON.parse(readFileSync(join(dir, 'operations.json'), 'utf8'));
    expect(days[1]).toMatchObject({
      scope: pilot,
      run: { mode: 'drill', plannedDate: '2026-05-02', machineCost: null, modelCalls: 0 },
    });
    expect(days[0].run.sources[0].elapsedMs).toBeGreaterThanOrEqual(0);
    expect((await run(2, false, 'ecos-cn')).summary.runnable).toEqual(['ecos-cn']);
    await run(3, true, gh.id);
    const missing = (await run(4, false)).summary;
    expect(missing.missing).toEqual(['2026-05-03']);
    expect(missing.missingByFeed).not.toHaveProperty(gh.id);
    expect(missing.missingByFeed[low.id]).toEqual(['2026-05-03']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
