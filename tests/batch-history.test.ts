import { expect, test } from 'vitest';
import { historicalEdition, history, replay } from '../tools/editorial/history';
import { backlog, loadPlan } from '../tools/editorial/backlog';
import { historicalScope, inventory } from '../tools/release/audit';

const log = history('.');

test('a pinned historical comparison validates the same prefix as a full read', () => {
  const expected = replay(log.slice(0,5));
  const actual = historicalEdition('.',5);
  expect(actual.last?.id).toBe(expected.last?.id);
  expect(actual.data).toEqual(expected.data);
  expect(()=>historicalEdition('.',log.length+1)).toThrow('Unavailable historical revision');
  expect(()=>historicalEdition('.',0)).toThrow('Unavailable historical revision');
});
// This case replays the entire growing archive. The cases below use fixed historical prefixes.
test('each incremental release is attached to its own reviewed scope', { timeout: 60_000 }, () => {
  const edition = replay(log);
  const report = inventory('.', edition);
  const work = backlog(loadPlan('.'), report);
  const named = work.batches.filter((b) => b.batch);
  expect(new Set(named.map((b) => b.batch)).size).toBe(named.length);
  for (const b of named) {
    const introduction = log.find(
      (e) => e.action.kind === 'publish' && e.action.batches.some((item) => item.snapshot.name === b.batch),
    );
    if (!introduction) continue; // a draft may have a scope without any public edition
    expect(introduction.action.kind).toBe('publish');
    if (introduction.action.kind === 'publish') expect(introduction.action.batches).toHaveLength(1);
    expect(introduction.sequence).toBeGreaterThan(1);
    if (!b.revision) {
      expect(b.linked).toBe(0);
      continue;
    }
    const approved = edition.active.get(b.batch!)!;
    expect(approved.review.decision).toBe('approve');
    for (const row of b.rows.filter((row) => row.linked)) {
      expect(row.refs.length).toBeGreaterThan(0);
      expect(row.targets.every((t) => t.publishedRefs.some((ref) => row.refs.includes(ref)))).toBe(true);
    }
  }
});

test('the supplement links only supported claims without backdating the ADC report', { timeout: 60_000 }, () => {
  const before = inventory('.', replay(log.slice(0, 53)));
  const edition = replay(log.slice(0, 54));
  const after = inventory('.', edition);
  const plan = loadPlan('.');
  expect(backlog(plan,historicalScope('.',edition))).toEqual(backlog(plan,after));
  expect(before.source).toMatchObject({ linked: 708, editorialOnly: 7 });
  expect(after.source).toMatchObject({ linked: 715, editorialOnly: 0 });
  const targets = (start: number) => after.destinations.find((r) => r.start === start)!.targets;
  expect(targets(2055).map((t) => t.publishedRefs)).toEqual([['tiny-vga-share'], ['sg13-learner']]);
  for (const start of [1486, 1997]) expect(targets(start)[0].publishedRefs).toContain('run-three-adc-report');
  expect(targets(1486)[0].holds).toContain('after-collection-5-1486');
  expect(edition.data.events.filter((e) => e.sources.includes('run-three-adc-post'))).toEqual([
    expect.objectContaining({ on: '2026-12-24', kind: 'release', entity: 'wafer-space' }),
  ]);
  for (const start of [1993, 2098, 1954, 2100]) {
    const event = edition.data.events.find((e) => e.id === targets(start)[0].publishedRefs[0])!;
    expect(event.location).toBeUndefined();
  }
});

test('A02 keeps package dates distinct from project origins and online dates distinct from journal issues', () => {
  const version = replay(log.slice(0, 3));
  const batch = version.active.get('eda-origins')!;
  const plan = backlog(loadPlan('.'), historicalScope('.', version));
  expect(plan.batches.find((b) => b.id === 'A02')).toMatchObject({ revision: 3, linked: 13 });
  expect(plan.remaining).toBe(651);
  const { events, sources, news } = batch.snapshot.data;
  expect(events.filter((e) => e.entity === 'ngspice').map((e) => e.on)).toEqual(['1999-12-22', '2026-08-11']);
  expect(events.find((e) => e.id === 'osic-tools-2022')?.on).toBe('2022-12');
  expect(events.find((e) => e.id === 'chipyard-micro')).toMatchObject({ on: '2020-07', end: '2020-08' });
  expect(sources.find((s) => s.id === 'chipyard-paper')?.published).toBe('2020-05-22');
  const comparison = news.find((n) => n.id === 'dreamplace-report')!;
  for (const text of Object.values(comparison.summary)) expect(text).toMatch(/30.+40/);
  expect(events.find((e) => e.id === 'dreamplace-dac')?.sources).toEqual(['dreamplace-pdf', 'dreamplace-page']);
  expect(events.find((e) => e.id === 'openroad-nonprofit')?.related).toContain('openroad');
  expect(version.data.entities.filter((e) => e.id === 'openroad')).toHaveLength(1);
});

test('approved archive correction leaves the A02 narrative and the original timeline source intact', () => {
  const before = replay(log.slice(0, 3)),
    after = replay(log.slice(0, 4));
  expect(after.wiki).toEqual(before.wiki);
  expect(after.data.sources).toHaveLength(before.data.sources.length + 1);
  expect(after.data.sources.find((s) => s.id === 'openroad-governance')?.lines).toEqual(['42', '789-791']);
  for (const item of [...after.data.entities, ...after.data.events].filter((row) =>
    ['openroad-nonprofit', 'openroad-initiative'].includes(row.id),
  )) {
    expect(item.sources).toEqual(['openroad-governance', 'openroad-history']);
  }
});

test('A03 separates social announcements and observed hardware milestones', () => {
  const edition = replay(log.slice(0, 5));
  const { data } = edition.active.get('flows-silicon')!.snapshot;
  const rows = backlog(loadPlan('.'), historicalScope('.', edition));
  expect(rows.batches.find((b) => b.id === 'A03')).toMatchObject({ linked: 15, revision: 5 });
  expect(rows.remaining).toBe(636);
  expect(data.events.filter((e) => e.entity === 'greyhound').map((e) => [e.kind, e.on])).toEqual([
    ['tapeout', '2025-04'],
    ['return', '2025-12'],
  ]);
  expect(data.sources.find((s) => s.id === 'greyhound-post')?.published).toBe('2025-12-10');
  expect(data.events.find((e) => e.id === 'openlane2-announcement')?.on).toBe('2024-04-19');
  expect(data.sources.find((s) => s.id === 'librelane-history')?.published).toBe('2025-07-17');
  expect(data.sources.find((s) => s.id === 'librelane-followup')?.published).toBe('2025-08-18');
});
