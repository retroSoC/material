import { expect, test } from 'vitest';
import { assertLaunch, inventory } from '../tools/release/audit';
import { history, replay } from '../tools/editorial/history';

const first = replay(history('.').slice(0, 1));
const report = inventory('.', first);

test('the immutable launch has paired approvals and preserves differing date precision', () => {
  expect(report.revision).toBe(1);
  expect(report.published).toBe(9);
  expect(report.live.every((b) => b.reviewedAt && b.versions.zh && b.versions.en)).toBe(true);
  expect(Object.keys(first.wiki)).toHaveLength(17);
  expect(first.data.events).toHaveLength(19);
  expect(first.data.news).toHaveLength(14);
  expect(first.data.sources).toHaveLength(17);
  expect(first.data.events.find((r) => r.id === 'magic-start')?.on).toBe('1983-02');
  expect(first.data.events.find((r) => r.id === 'open-mpw-start')).toMatchObject({
    on: '2020-11-12',
    related: ['openlane', 'sky130'],
  });
  expect(first.data.events.find((r) => r.id === 'ieda-paper')).toMatchObject({
    kind: 'release',
    on: '2023-08-03',
  });
  expect(first.data.events.find((r) => r.id === 'ics55-release')?.on).toBe('2025-10');
  expect(first.data.sources.find((r) => r.id === 'ics55-docs')?.published).toBeUndefined();
  expect(first.data.metrics.map((m) => m.id)).toEqual(['tt01-projects']);
});

test('the intake ledger maps every row without treating a related draft as published', () => {
  expect(report.source).toMatchObject({ total: 715, unmapped: 0, checks: { hold: 7, explained: 7, gap: 7 } });
  expect(report.source.linked + report.source.editorialOnly).toBe(report.source.total);
  const combined = report.destinations.find((row) => row.start === 45)!;
  expect(combined.targets).toHaveLength(4);
  expect(combined.targets.filter((t) => t.publishedRefs.length).map((t) => t.id)).toEqual(['ieda-paper']);
  expect(report.source.marked).toContainEqual({
    id: 'ecos-first-results',
    holds: ['ecos-cores-75-119-1421-1448'],
  });
});

test('the launch gate rejects an absent anchor, unreviewed revisions and unexamined holds', () => {
  // Test the first-edition policy without binding future drafts to these receipts.
  const status = report.live.map(({ name }) => ({ name, live: 'v1', status: 'published' }));
  const candidate = { ...report, states: status, incomplete: [], outdated: [] };
  expect(() => assertLaunch(candidate)).not.toThrow();
  expect(() =>
    assertLaunch({ ...candidate, live: candidate.live.filter((b) => b.name !== 'physical-design') }),
  ).toThrow('batch set');
  expect(() =>
    assertLaunch({ ...candidate, live: candidate.live.filter((b) => b.name !== 'shuttles') }),
  ).toThrow('batch set');
  expect(() => assertLaunch({ ...candidate, outdated: ['tt01'] })).toThrow();
  expect(() => assertLaunch({ ...candidate, states: [] })).toThrow('sign-off');
  expect(() => assertLaunch({ ...candidate, source: { ...report.source, marked: [] } })).toThrow();
});
