import { expect, test } from 'vitest';
import { history, issue, replay } from '../tools/editorial/history';
import { inventory } from '../tools/release/audit';
import { backlog, loadPlan } from '../tools/editorial/backlog';

const log = history('.');
const launch = inventory('.', replay(log.slice(0, 1)));
const second = replay(log.slice(0, 2));
const report = inventory('.', second);
const plan = loadPlan('.');
const current = backlog(plan, report);

test('freeze the original complement and keep the plan independent of later drafts', () => {
  expect(plan.launch).toEqual(
    launch.destinations.filter((r) => r.targets.some((t) => t.publishedRefs.length)).map((r) => r.start),
  );
  expect(backlog(plan, launch)).toMatchObject({ total: 679, linked: 0, remaining: 679 });
  expect(current.batches).toHaveLength(45);
  const rows = current.batches.flatMap((b) => b.rows);
  expect(new Set(rows.map((r) => r.rowId)).size).toBe(679);
  expect(
    ['milestone', 'detail', 'metric', 'tapeout', 'account'].map(
      (kind) => rows.filter((r) => r.kind === kind).length,
    ),
  ).toEqual([66, 433, 31, 30, 119]);
  expect(
    ['A', 'B', 'C', 'D', 'E'].map(
      (prefix) => current.batches.filter((b) => b.id.startsWith(prefix)).flatMap((b) => b.rows).length,
    ),
  ).toEqual([213, 41, 116, 285, 24]);
  const blocked = new Set(report.issues.filter((i) => ['hold', 'gap'].includes(i.status)).map((i) => i.id));
  for (const b of current.batches)
    for (const r of b.rows) {
      if (r.issues.some((id) => blocked.has(id))) expect(b.id.startsWith('E')).toBe(true);
    }
});

test('a shared project does not publish an index row before its own review or after withdrawal', { timeout: 30000 }, () => {
  const index = log.findIndex(
    (item) => item.action.kind === 'publish' &&
      item.action.batches.some((b) => b.snapshot.name === 'asian-contributors'),
  );
  expect(index).toBeGreaterThan(0);
  const edition = replay(log.slice(0, index + 1));
  const links = (report: ReturnType<typeof inventory>) =>
    report.destinations.find((row) => row.start === 1968)!.targets[0].publishedRefs;
  expect(links(launch)).toEqual([]);
  expect(links(inventory('.', edition))).toEqual(['ysyx']);
  const withdrawal = issue(edition.last, {
    kind: 'withdraw',
    target: 'yuchi-miao',
    editor: 'Test editor',
    reason: 'Check a shared project after withdrawing the index batch.',
  });
  const after = replay([...log.slice(0, index + 1), withdrawal]);
  expect(after.active.has('asian-contributors')).toBe(false);
  expect(after.data.entities.some((row) => row.id === 'ysyx')).toBe(true);
  expect(links(inventory('.', after))).toEqual([]);
});

test('a batch cannot duplicate or drop a row, take launch records or separate a shared target', () => {
  const check = (change: (p: typeof plan) => void) => {
    const copy = structuredClone(plan);
    change(copy);
    expect(() => backlog(copy, report)).toThrow();
  };
  check((p) => p.plan[1].starts.push(18));
  check((p) => p.plan[0].starts.pop());
  check((p) => (p.plan[0].starts[0] = 16));
  check((p) => p.plan[1].starts.push(p.plan[0].starts.splice(0, 1)[0]));
  check((p) => (p.plan[1].id = 'A01'));
  check((p) => (p.plan[1].batch = 'not-a-batch'));
});

test('A01 links exactly fifteen intake rows to reviewed content and does not publish another batch', () => {
  expect(current).toMatchObject({ total: 679, linked: 15, remaining: 664 });
  expect(report.source).toMatchObject({ linked: 51, editorialOnly: 664 });
  expect(current.batches.filter((b) => b.linked > 0).map((b) => b.id)).toEqual(['A01']);
  expect(current.batches[0].rows.map((r) => r.start)).toEqual([
    18, 19, 20, 21, 22, 23, 24, 244, 270, 273, 291, 294, 297, 303, 306,
  ]);
  const data = second.active.get('eda-history')!.snapshot.data;
  expect([data.sources.length, data.entities.length, data.events.length, data.news.length]).toEqual([
    15, 7, 9, 4,
  ]);
  expect(second.data.entities).toHaveLength(24);
  expect(second.data.events).toHaveLength(28);
  expect(second.data.news).toHaveLength(18);
  expect(data.events.filter((e) => e.entity === 'verilator').map((e) => e.on)).toEqual([
    '1994',
    '1998',
    '2001',
  ]);
  expect(data.events.filter((e) => e.entity === 'cocotb').map((e) => e.on)).toEqual(['2013-06-12']);
  expect(data.sources.find((s) => s.id === 'cocotb-ten')?.published).toBe('2023-06-12');
  expect(data.events.find((e) => e.id === 'openroad-darpa')?.on).toBe('2018-07');
  expect(data.sources.find((s) => s.id === 'openroad-grant')?.published).toBe('2018-07-24');
  expect(data.events.some((e) => e.kind === 'tapeout')).toBe(false);
  const withdrawn = { ...report, live: report.live.filter((b) => b.name !== 'eda-history') };
  expect(backlog(plan, withdrawn).linked).toBe(0);
});
