import { expect, test } from 'vitest';
import { history, replay } from '../tools/editorial/history';
import { backlog, loadPlan } from '../tools/editorial/backlog';
import { inventory } from '../tools/release/audit';

const log = history('.');
test('each incremental release is attached to its own reviewed scope', () => {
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

test('A02 keeps package dates distinct from project origins and online dates distinct from journal issues', () => {
  const version = replay(log.slice(0, 3));
  const batch = version.active.get('eda-origins')!;
  const plan = backlog(loadPlan('.'), inventory('.', version));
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
