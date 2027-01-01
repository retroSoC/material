import assert from 'node:assert/strict';
import { join } from 'node:path';
import { batches, digest, groups, read } from '../editorial/batch';
import { batchStatuses } from '../editorial/review';
import { loadPlan } from '../editorial/plan';
import { latestReview, type Edition } from '../editorial/history';

type IntakeEntry = { id: string; preview: string[]; records: string[]; holds: string[] };
type Issue = { id: string; status: string; field: string; lines: number[] };
export const launchIds = [
  'magic',
  'opencores',
  'leon',
  'risc-v',
  'sky130',
  'open-mpw',
  'openlane',
  'tiny-tapeout',
  'tt01',
  'xiangshan',
  'ysyx',
  'ieda',
  'ecos',
  'retrosoc',
  'ics55',
  'ttihp27a',
];

export function inventory(root: string, edition: Edition, requireCurrent = false) {
  const states = batchStatuses(root, edition, batches(root));
  return {
    ...scopeInventory(root, edition, requireCurrent),
    pending: states.filter((b) => b.status !== 'published').length,
    incomplete: states.filter((b) => b.status === 'incomplete').map((b) => b.name),
    outdated: states.filter((b) => b.status === 'outdated').map((b) => b.name),
    states,
  };
}

// Historical attribution depends on the signed edition and the intake map.
// It cannot answer release readiness, which also requires current drafts.
export function historicalScope(root: string, edition: Edition) {
  return {...scopeInventory(root, edition, false), states: batches(root).map(({name})=>({name}))};
}

function scopeInventory(root: string, edition: Edition, requireCurrent: boolean) {
  const file = (name: string) => read(join(root, 'data/library', name));
  const input = JSON.parse(file('manifest.json'));
  const entries: IntakeEntry[] = file('entries.jsonl')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const issues: Issue[] = JSON.parse(file('review.json')).issues;
  const active = new Set(groups.flatMap((group) => edition.data[group].map((row) => row.id)));
  const live = [...edition.active].map(([name, { snapshot, review }]) => {
    if (requireCurrent)
      assert.equal(
        digest(latestReview(root, name) ?? null),
        digest(review),
        'Missing or changed launch receipt for ' + name,
      );
    return {
      name,
      revision: edition.bases.get(name),
      versions: review.versions,
      reviewedAt: review.reviewedAt,
      records: groups.flatMap((group) => snapshot.data[group].map((r) => r.id)),
    };
  });
  // Shared entities may predate the review of an index row. Outside the
  // frozen launch set, only the row's own live batch can publish its links.
  const plan = loadPlan(root);
  assert.equal(plan.source, input.commit, 'Migration base changed');
  const scope = new Map(plan.launch.map((start) => [start, active] as const));
  for (const { starts, batch } of plan.plan) {
    const records = new Set(live.find((item) => item.name === batch)?.records ?? []);
    for (const start of starts) {
      assert(!scope.has(start), 'Repeated intake line ' + start);
      scope.set(start, records);
    }
  }
  const mapping = file('mapping.tsv').trim().split('\n').slice(1);
  const links = new Map(entries.map((row) => [row.id, row]));
  const destinations = mapping.flatMap((line) => {
    const [start, end, kind, rowId, ids, flags] = line.split('\t');
    if (!(kind in input.counts)) return [];
    const allowed = scope.get(Number(start));
    assert(allowed, 'Unassigned intake line ' + start);
    const targets = ids.split(',').map((id) => {
      const item = links.get(id);
      assert(item && item.records.includes(rowId), 'Missing intake mapping for ' + rowId);
      return { id, publishedRefs: item.preview.filter((ref) => allowed.has(ref)), holds: item.holds };
    });
    return [
      { start: Number(start), end: Number(end), kind, rowId, targets, issues: flags ? flags.split(',') : [] },
    ];
  });
  assert.equal(destinations.length, input.records);
  assert.equal(new Set(destinations.map((row) => row.rowId)).size, input.records);
  const linked = destinations.filter((r) => r.targets.some((t) => t.publishedRefs.length)).length;
  const statuses = issues.reduce<Record<string, number>>((counts, item) => {
    counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  }, {});
  const published = new Set(
    destinations.flatMap((row) => row.targets.filter((t) => t.publishedRefs.length).map((t) => t.id)),
  );
  const marked = entries
    .filter((item) => item.holds.length && published.has(item.id))
    .map((item) => ({ id: item.id, holds: item.holds }));
  return {
    source: {
      commit: input.commit,
      sha256: input.sha256,
      total: input.records,
      linked,
      editorialOnly: input.records - linked,
      entries: entries.length,
      unmapped: input.records - destinations.length,
      checks: statuses,
      marked,
    },
    revision: edition.last?.sequence ?? 0,
    published: live.length,
    live,
    issues,
    destinations,
  };
}

// Specific to the reviewed first edition. Subsequent withdrawals can remove a
// launch entry. Their history must still replay and pass all public site checks.
export function assertLaunch(report: ReturnType<typeof inventory>) {
  assert.equal(report.revision, 1);
  assert.deepEqual(
    report.live.map((batch) => batch.name).sort(),
    [
      'early-silicon',
      'education',
      'isa',
      'physical-design',
      'retrosoc',
      'shuttles',
      'skywater',
      'tt01',
      'yanqihu',
    ],
    'Unexpected launch batch set',
  );
  assert.equal(report.source.total, 715);
  assert.equal(report.source.unmapped, 0);
  assert.deepEqual(report.incomplete, []);
  assert.deepEqual(report.outdated, []);
  const active = new Set(report.live.flatMap((b) => b.records));
  for (const id of launchIds) assert(active.has(id), 'Missing launch coverage for ' + id);
  for (const batch of report.live)
    assert(
      report.states.some((s) => s.name === batch.name && s.status === 'published'),
      'Launch input or sign-off changed: ' + batch.name,
    );
  // The ECOS board test is cited independently. Its uncertain aggregate core
  // count is excluded from the reviewed edition and kept in the intake ledger.
  assert.deepEqual(report.source.marked, [
    { id: 'ecos-first-results', holds: ['ecos-cores-75-119-1421-1448'] },
  ]);
}
