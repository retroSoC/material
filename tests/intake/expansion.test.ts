import { expect, it } from 'vitest';
import { parse } from 'yaml';
import { read } from '../../tools/editorial/batch';
import { registrySchema } from '../../schemas/intake';
import { loadArchive } from '../../tools/archive';
import { collect } from '../../tools/intake/collect';
import { articleUrl } from '../../tools/intake/http';
import { emptyState, applyBatch, runCollection } from '../../tools/intake/state';
import { leads, watch } from '../../tools/intake/signals';

const feeds = registrySchema.parse(parse(read('editorial/feeds.yaml')));
const get = (id: string) => feeds.find((f) => f.id === id)!;
const period = { since: '2026-12-01', until: '2026-12-25' };
it('keeps repository identity when expanding GitHub and rejects other paths', () => {
  const f = get('librelane-releases');
  expect(() => articleUrl(f, 'https://github.com/YosysHQ/yosys/releases/tag/v1')).toThrow();
  expect(articleUrl(f, 'https://github.com/librelane/librelane/releases/tag/3.0')).toContain('3.0');
  expect(() => articleUrl(get('riscv-news'), 'https://lowrisc.org/news/example/')).toThrow();
});
it('keeps the paper checkpoint on an empty daily edition and still rejects malformed feeds', async () => {
  const state = emptyState(),
    feed = get('arxiv-architecture');
  state.sources[feed.id] = { failures: 0, through: '2026-12-20' };
  const run = (text: string) =>
    runCollection(
      [feed],
      period,
      async () => ({ text }),
      state,
      () => {},
      { dryRun: true },
    );
  const daily =
    '<feed><id>http://rss.arxiv.org/atom/cs.AR</id><updated>2026-12-25T00:00:00Z</updated></feed>';
  expect((await run(daily)).sources[0].result).toBe('empty');
  expect(state.sources[feed.id].through).toBe('2026-12-20');
  expect((await run('<feed/>')).sources[0].result).toBe('failed');
});
it('treats an arXiv revision as a new version, not a second work', async () => {
  const f = get('arxiv-architecture');
  const state = emptyState();
  for (const version of ['v1', 'v2', 'v2', 'v1']) {
    const batch = await collect(f, period, async () => ({
      text:
        '<feed><entry><title>Design</title><id>oai:arXiv.org:2612.12345' +
        version +
        '</id><published>2026-12-10T08:00:00Z</published><link href="https://arxiv.org/abs/2612.12345"/><summary>Demo</summary></entry></feed>',
    }));
    applyBatch(state, f.id, batch, new Date().toISOString());
  }
  expect(Object.keys(state.candidates)).toHaveLength(1);
  expect(Object.values(state.candidates)[0].revisions.map((r) => r.upstreamVersion)).toEqual(['v1', 'v2']);
});
it('separates Chinese ECOS index notices from the actual event dates', async () => {
  const batch = await collect(get('ecos-cn'), period, async () => ({
    text: '<article class="md-post"><time datetime="2026-12-10"></time><h2><a href="20261210_demo/">活动回顾</a></h2></article>',
  }));
  expect(batch.rows[0]).toMatchObject({
    language: 'zh',
    published: '2026-12-10',
    url: 'https://openecos.com/news/20261210_demo/',
  });
});
it('preserves attribution and cancelled runs while flagging leads for review', () => {
  const post = {
    author: '@example',
    identity: 'https://example.org/profile',
    channel: 'social',
    published: '2026-12-10',
    url: 'https://x.com/example/status/1234567890123456789',
    language: 'en',
    title: 'TT10 received?',
  };
  expect(() => leads([{ ...post, author: 'unknown' }])).toThrow();
  expect(() => leads([{ ...post, identity: undefined }])).toThrow();
  expect(() => leads([{ ...post, identity: post.url.replace('x.com', 'twitter.com') }])).toThrow('separate');
  const rows = leads([
    post,
    { ...post, url: 'https://x.com/example/status/1234567890123456788', title: 'IHP-2504 deadline' },
  ]);
  const state = emptyState();
  applyBatch(state, rows[0].feed, { rows, holds: [] }, new Date().toISOString());
  const data = loadArchive();
  const result = watch(data, state, '2027-03-09');
  expect(result.find((r) => r.id === 'ihp-2504')?.signals.map((s) => s.action)).toEqual(['check-deadline']);
  expect(result.find((r) => r.id === 'tt10')).toMatchObject({
    status: 'cancelled',
    submittedProjects: null,
    signals: [{ action: 'check-delivery' }],
  });
  expect(result.find((r) => r.id === 'ttihp27a')).toMatchObject({
    window: 'expired',
    status: 'open',
    reviewNeeded: true,
  });
  expect(result.find((r) => r.id === 'tt01')?.submittedProjects).toBe(152);
  expect(data.tapeouts.find((t) => t.id === 'tt10')?.status).toBe('cancelled');
});
