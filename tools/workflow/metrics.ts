import { z } from 'zod';

// One record per original goal. Keep only operational facts in the ignored
// local batch. Completion is an observation, never an authorization to merge.
export const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const category = z.enum(['maintenance', 'cross-module', 'core']);
export const endpoint = z.enum(['pr', 'merge']);
export const cohort = z.strictObject({
  opened: z.iso.datetime(),
  hours: z.int().positive().max(24 * 366),
  maxRetries: z.int().nonnegative(),
  kind: category,
  target: endpoint,
  goals: z.array(identifier).min(1).refine(ids => new Set(ids).size === ids.length, 'Duplicate goal ID.'),
});
type Cohort = z.infer<typeof cohort>;
const interventions = ['prompt', 'correction', 'manual-rerun', 'takeover', 'approval', 'manual-merge'] as const;
export const event = z.enum([...interventions, 'retry', 'conflict', 'blocked', 'timeout', 'cancelled', 'reverted']);
const numberId = z.string().regex(/^[1-9]\d*$/);
const result = z.strictObject({
  sha: z.string().regex(/^[0-9a-f]{40}$/),
  pr: numberId,
  run: numberId,
  at: z.iso.datetime(),
});
export const goal = z.strictObject({
  id: identifier,
  kind: category,
  target: endpoint,
  started: z.iso.datetime(),
  events: z.array(event),
  retiredRuns: z.array(numberId).default([]),
  pr: result.optional(),
  merge: result.optional(),
}).refine(({ pr, merge }) => !merge || (pr?.pr === merge.pr && pr.run !== merge.run),
  'A main result needs a distinct PR run for the same pull request.')
  .refine(({ started, pr, merge }) =>
    (!pr || Date.parse(pr.at) >= Date.parse(started)) &&
    (!pr || !merge || Date.parse(merge.at) >= Date.parse(pr.at)), 'Evidence out of order.')
  .refine(({ pr, merge, retiredRuns }) =>
    !retiredRuns.some(id => id === pr?.run || id === merge?.run), 'Superseded run.');
export type Goal = z.infer<typeof goal>;

function retire(item: Goal, phase: 'pr' | 'merge') {
  const previous = item[phase];
  if (previous) item.retiredRuns.push(previous.run);
  delete item[phase];
}

export function record(item: Goal, action: string, ...evidence: string[]) {
  if (action === 'pr' || action === 'merge') {
    if (evidence.length !== 3) throw new Error('Provide the SHA, PR number and run ID.');
    const [sha, pr, run] = evidence;
    const next = result.parse({ sha, pr, run, at: new Date().toISOString() });
    if (item.pr && item.pr.pr !== pr) throw new Error('PR number changed for this goal.');
    if (action === 'merge' && !item.pr) throw new Error('Record verified PR evidence first.');
    if (item[action]?.sha === sha && item[action]?.run === run) return;
    if (item.retiredRuns.includes(run) || item.pr?.run === run || item.merge?.run === run) {
      throw new Error('A run ID can only establish one result.');
    }
    retire(item, 'merge');
    if (action === 'pr') retire(item, 'pr');
    item[action] = next;
  } else {
    if (evidence.length) throw new Error('Unexpected argument.');
    const entry = event.parse(action);
    if (entry === 'blocked') {
      retire(item, 'pr');
      retire(item, 'merge');
    }
    item.events.push(entry);
  }
}

function deadlineFor(batch: Cohort) {
  return Date.parse(batch.opened) + batch.hours * 3_600_000;
}

export function checkMembership(batch: Cohort, item: Goal, writingAt?: number) {
  if (!batch.goals.includes(item.id) || batch.kind !== item.kind || batch.target !== item.target ||
      Date.parse(item.started) < Date.parse(batch.opened)) {
    throw new Error('Goal is outside the registered cohort.');
  }
  if (writingAt !== undefined && (writingAt < Date.parse(item.started) || writingAt >= deadlineFor(batch))) {
    throw new Error('Outside the observation window. Preserve the closed batch.');
  }
}

export function summarize(items: Goal[], batch?: Cohort, now = Date.now()) {
  const deadline = batch ? deadlineFor(batch) : Infinity;
  const observing = !!batch && now < deadline;
  const seen = new Set<string>();
  const runs = new Set<string>();
  const rows = items.map(item => {
    if (seen.has(item.id)) throw new Error('Duplicate goal ID in batch.');
    seen.add(item.id);
    if (batch) {
      checkMembership(batch, item);
      for (const run of [...item.retiredRuns, item.pr?.run, item.merge?.run]) {
        if (!run) continue;
        if (runs.has(run)) throw new Error('A run cannot complete multiple original goals.');
        runs.add(run);
      }
    }
    const human = item.events.filter(e => interventions.some(i => i === e)).length;
    const stopped = item.events.findLast(e => ['timeout', 'cancelled', 'reverted'].includes(e));
    const evidence = item[item.target];
    // A fresh PR run resolves the old block, even if main has not run yet.
    const blocked = !item.pr && item.events.includes('blocked');
    const retries = item.events.filter(e => e === 'retry').length;
    const late = evidence ? Date.parse(evidence.at) >= deadline : now >= deadline;
    const status = stopped ?? (late ? 'timeout' : evidence ? 'verified' : blocked ? 'blocked' : 'pending');
    return {
      id: item.id, kind: item.kind, target: item.target, status, human,
      pr: item.pr, merge: item.merge,
      retries, overBudget: batch ? retries > batch.maxRetries : null,
      conflicts: item.events.filter(e => e === 'conflict').length,
      minutes: evidence ? Math.round((Date.parse(evidence.at) - Date.parse(item.started)) / 60000) : null,
    };
  });
  const missing = batch?.goals.filter(id => !seen.has(id)) ?? [];
  const total = rows.length + missing.length;
  const verified = rows.filter(row => row.status === 'verified');
  const unattended = verified.filter(row => row.human === 0 && !row.overBudget).length;
  const cohorts = new Set(rows.map(row => row.kind + '/' + row.target));
  if (batch) cohorts.add(batch.kind + '/' + batch.target);
  return {
    total, verified: verified.length, unattended,
    observation: batch ? { opened: batch.opened, deadline: new Date(deadline).toISOString(),
      maxRetries: batch.maxRetries, observing } : null,
    unknown: missing.length,
    cohorts: [...cohorts],
    unattendedRate: !observing && cohorts.size === 1 ? unattended / total : null,
    interventions: rows.reduce((n, row) => n + row.human, 0),
    rows: [...rows, ...missing.map(id => ({ id, status: 'unknown', human: null }))],
  };
}

// Preserve the denominator. Timing, conflicts and retries are workload
// indicators. Do not estimate cost from unknown invoices or missing records.
export function compareBatches(before: ReturnType<typeof summarize>, after: ReturnType<typeof summarize>) {
  const duration = (s: ReturnType<typeof summarize>) => s.observation ?
    Date.parse(s.observation.deadline) - Date.parse(s.observation.opened) : null;
  if (!before.observation || !after.observation || duration(before) !== duration(after) ||
    before.observation.maxRetries !== after.observation.maxRetries ||
    before.cohorts.length !== 1 || after.cohorts.length !== 1 || before.cohorts[0] !== after.cohorts[0] ||
    Date.parse(before.observation.opened) >= Date.parse(after.observation.opened)) {
    throw new Error('Compare registered batches of the same kind, target, window and retry budget in time order.');
  }
  const runs = (s: ReturnType<typeof summarize>) => s.rows.flatMap(row =>
    'pr' in row ? [row.pr?.run, row.merge?.run].filter(Boolean) : []);
  const earlier = new Set(runs(before));
  if (runs(after).some(id => earlier.has(id))) throw new Error('A run cannot count toward both batches.');
  const overlap = Date.parse(before.observation.deadline) > Date.parse(after.observation.opened);
  const totals = (s: ReturnType<typeof summarize>) => {
    const elapsed = s.rows.flatMap(row => 'minutes' in row && row.minutes !== null ? [row.minutes] : []);
    return { selected: s.total, verified: s.verified, unknown: s.unknown,
      interventions: s.interventions, retries: s.rows.reduce((n, r) => n + ('retries' in r ? r.retries : 0), 0),
      conflicts: s.rows.reduce((n, r) => n + ('conflicts' in r ? r.conflicts : 0), 0),
      overBudget: s.rows.filter(r => 'overBudget' in r && r.overBudget).length,
      timed: elapsed.length, elapsedMinutes: elapsed.reduce((total, v) => total + v, 0),
      unattendedRate: s.unattendedRate };
  };
  return { cohort: before.cohorts[0], overlap, provisional: overlap || before.observation.observing ||
    after.observation.observing || before.unknown > 0 || after.unknown > 0,
    earlier: totals(before), later: totals(after) };
}
