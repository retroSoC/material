import { it, expect } from 'vitest';
import { applyBatch, emptyState } from '../../tools/intake/state';
import { observation } from '../../tools/intake/collect';
import { analyze, referenceData } from '../../tools/intake/match';
import { decide, reviewStats } from '../../tools/intake/triage';
import { pilotRows } from '../../tools/intake/pilot';
import { proofTemplate } from '../../tools/intake/proofs';

const refs = referenceData();
const first = '2026-01-01T00:00:00.000Z';
const updated = '2026-01-21T00:00:00.000Z';
const note = { reason: 'Review source change', minutes: 3 };
it('keeps rejection history and measures the current revision rather than original age', () => {
  const s = emptyState();
  const collect = (title: string, time: string) => {
    const row = observation(
      {
        title,
        feed: 'ecos-cn',
        nativeId: 'example',
        language: 'zh',
        url: 'https://openecos.com/news/example/',
        published: '2025-12-01',
      },
      title,
    );
    return applyBatch(s, row.feed, { rows: [row], holds: [] }, time);
  };
  collect('中文原文', first);
  const groups = () => analyze(s, refs).groups;
  const queue = (at: string) => reviewStats(s, groups(), new Date(at));
  const g = groups()[0];
  const reject = { ...note, group: g.id, version: g.version, outcome: 'reject' };
  decide(s, reject, new Date(first), refs);
  expect(collect('中文原文', updated)).toEqual({ added: 0, revised: 0 });
  expect(queue(updated).pending).toBe(0);
  expect(() => proofTemplate(analyze(s, refs))).toThrow();
  collect('中文原文更正', updated);
  expect(queue(updated).suggested[0]).toMatchObject({
    queuedAt: updated,
    firstSeen: first,
    priority: 0,
    waitMs: 0,
  });
  expect(() => decide(s, reject, new Date(updated), refs)).toThrow(/Stale/);
  expect(queue('2026-01-22T23:59:00Z').overdue).toBe(0);
  expect(queue('2026-01-23T00:00:00Z').overdue).toBe(1);
  const change = { ...reject, version: groups()[0].version, outcome: 'correction' };
  decide(s, change, new Date('2026-01-23T00:00:00Z'), refs);
  expect(queue('2026-01-23T00:00:00Z').daily['2026-01-23']).toMatchObject({ late: 1, minutes: 3 });
  expect(s.decisions).toHaveLength(2);
  expect(() => decide(s, change, new Date(updated), refs)).toThrow(/Already/);
  collect('撤回公告', '2026-01-24T00:00:00Z');
  delete Object.values(s.candidates)[0].revisionTimes;
  expect(queue('2026-01-30T00:00:00Z')).toMatchObject({
    pending: 1,
    overdue: 0,
    unknown: 1,
    oldestWaitMs: null,
  });
  expect(queue('2026-01-30T00:00:00Z').suggested[0].priority).toBe(0);
});
it('prioritizes withdrawn source URLs and rejects reintroduction as new work', () => {
  const s = emptyState();
  const item = observation(
    {
      feed: 'ecos-cn',
      nativeId: 'old',
      title: 'Announcement',
      url: 'https://openecos.com/news/retired/',
      language: 'zh',
      published: '2025-03-01',
    },
    'original',
  );
  applyBatch(s, item.feed, { rows: [item], holds: [] }, first);
  const retired = { ...refs, retired: new Set([item.url]) };
  const groups = analyze(s, retired).groups;
  const g = groups[0];
  expect(g.route).toBe('retired-source');
  expect(reviewStats(s, groups, new Date(first)).suggested[0].priority).toBe(0);
  expect(() =>
    decide(s, { ...note, group: g.id, version: g.version, outcome: 'new-event' }, new Date(first), retired),
  ).toThrow();
});

it('requeues a broken link without deleting its earlier decision or inventing a wait time', () => {
  const s = emptyState();
  const item = observation(
    {
      feed: 'ecos-cn',
      nativeId: 'ics',
      title: 'PDK',
      url: 'https://openecos.com/news/ics/',
      language: 'zh',
      published: '2025-10-20',
    },
    'original',
  );
  applyBatch(s, item.feed, { rows: [item], holds: [] }, first);
  const g = analyze(s, refs).groups[0];
  const form = { ...note, group: g.id, version: g.version };
  const at = new Date(first);
  decide(s, { ...form, outcome: 'link-event', event: 'ics55-release' }, at, refs);
  expect(reviewStats(s, analyze(s, refs).groups, at).pending).toBe(0);
  const current = { ...refs, archive: structuredClone(refs.archive) };
  const event = current.archive.events.find((e) => e.id === 'ics55-release')!;
  event.on = '2025-09';
  expect(analyze(s, current).groups[0].staleLink).toBe(true);
  event.on = '2025-10';
  current.archive.sources.find((source) => source.id === event.sources[0])!.name.zh += '修订';
  expect(analyze(s, current).groups[0].staleLink).toBe(true);
  current.archive.events = current.archive.events.filter((e) => e.id !== event.id);
  const groups = analyze(s, current).groups;
  expect(groups[0].decision).toBeUndefined();
  expect(reviewStats(s, groups, at)).toMatchObject({ pending: 1, unknown: 1, overdue: 0 });
  decide(s, { ...form, outcome: 'need-evidence' }, at, current);
  expect(s.decisions?.map((d) => d.outcome)).toEqual(['link-event', 'need-evidence']);
  expect(analyze(s, refs).groups[0].decision?.outcome).toBe('need-evidence');
});

it('routes both languages together, requires an event for linkage and retains follow-up decisions', () => {
  const s = emptyState();
  const rows = pilotRows(refs).filter((o) => o.feed === 'xiangshan-blog');
  applyBatch(s, 'xiangshan-blog', { rows, holds: [] }, first);
  const g = analyze(s, refs).groups[0];
  const hold = { ...note, group: g.id, version: g.version, outcome: 'need-evidence' };
  const at = new Date(first);
  expect(decide(s, hold, at, refs).sources).toHaveLength(2);
  expect(() => decide(s, { ...hold, outcome: 'link-event', event: 'absent' }, at, refs)).toThrow(
    /existing event/,
  );
  decide(s, { ...hold, outcome: 'link-event', event: 'yanqihu-return' }, at, refs);
  const report = reviewStats(s, analyze(s, refs).groups, at);
  expect(report.pending).toBe(0);
  expect(report.daily['2026-01-01']).toMatchObject({ decisions: 2, firstRoutes: 1, minutes: 6 });
});
