import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { read, slug } from './batch';
import { history, replay } from './history';
import { inventory } from '../release/audit';

const starts = z.array(z.int().positive()).nonempty();
const planSchema = z.strictObject({
  source: z.string().regex(/^[0-9a-f]{40}$/),
  launch: starts.length(36),
  plan: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[A-E]\d{2}$/),
        name: z.string().trim().min(1),
        batch: slug.optional(),
        starts,
      }),
    )
    .nonempty(),
});
export function loadPlan(root: string) {
  return planSchema.parse(parse(read(join(root, 'editorial/backlog.yaml'))));
}

export function backlog(input: ReturnType<typeof loadPlan>, report: ReturnType<typeof inventory>) {
  const plan = planSchema.parse(input);
  assert.equal(report.source.commit, plan.source, 'Migration base changed');
  const launch = new Set(plan.launch);
  const indexed = new Map(report.destinations.map((row) => [row.start, row]));
  assert.equal(indexed.size, 715);
  assert(launch.size === 36 && plan.launch.every((line) => indexed.has(line)), 'Invalid launch selection');
  const assigned = new Set<number>();
  const owners = new Map<string, string>();
  const result = plan.plan.map(({ id, name, starts, batch }, i) => {
    assert(!i || plan.plan[i - 1].id < id, 'Duplicate or unordered batch ' + id);
    if (batch)
      assert(
        report.states.some((state) => state.name === batch),
        'Unknown editorial batch ' + batch,
      );
    // A published ancestor, an existing shared source or a draft is insufficient.
    const active = report.live.find((item) => item.name === batch);
    const references = new Set(active?.records ?? []);
    const rows = starts.map((start) => {
      const row = indexed.get(start);
      assert(row && !launch.has(start) && !assigned.has(start), 'Missing, duplicate or launch line ' + start);
      assigned.add(start);
      for (const target of row.targets) {
        assert(
          !owners.has(target.id) || owners.get(target.id) === id,
          'Shared target split across batches: ' + target.id,
        );
        owners.set(target.id, id);
      }
      const matched = row.targets.map((target) => target.publishedRefs.filter((ref) => references.has(ref)));
      const linked = matched.every((ids) => ids.length > 0);
      return { ...row, refs: [...new Set(matched.flat())], linked };
    });
    return { id, name, batch, revision: active?.revision, rows, linked: rows.filter((r) => r.linked).length };
  });
  assert.equal(assigned.size, 679, 'Incomplete backlog');
  const linked = result.reduce((n, b) => n + b.linked, 0);
  return { batches: result, total: assigned.size, linked, remaining: assigned.size - linked };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const root = process.cwd();
  const report = inventory(root, replay(history(root)));
  const plan = backlog(loadPlan(root), report);
  const filter = process.argv[2];
  const selected = plan.batches.filter((b) => !filter || b.id === filter);
  assert(selected.length, 'Unknown batch ' + filter);
  const lines = [
    'batch\tstart\tend\tkind\trowId\ttargets\tissues\teditorialBatch\tversion\tmatchedIDs\tlinked',
  ];
  for (const b of plan.batches) {
    if (selected.includes(b)) console.log(b.id, b.name, b.linked + '/' + b.rows.length, b.batch ?? '');
    for (const row of b.rows) {
      const issues = [...new Set([...row.issues, ...row.targets.flatMap((t) => t.holds)])];
      const values = [
        b.id,
        row.start,
        row.end,
        row.kind,
        row.rowId,
        row.targets.map((t) => t.id).join(','),
        issues.join(','),
        b.batch ?? '',
        b.revision ?? '',
        row.refs.join(','),
        row.linked,
      ];
      lines.push(values.join('\t'));
      if (filter === b.id) console.log(lines.at(-1));
    }
  }
  const dir = join(root, '.cache/editorial');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'backlog.tsv'), lines.join('\n') + '\n');
  console.log(
    'v' + report.revision,
    '·',
    plan.total,
    'records ·',
    plan.linked,
    'linked ·',
    plan.remaining,
    'remaining · .cache/editorial/backlog.tsv',
  );
}
