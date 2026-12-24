import { z } from 'zod';

// One record per original goal. Keep only operational facts in the ignored
// local batch. Completion is an observation, never an authorization to merge.
export const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const category = z.enum(['maintenance', 'cross-module', 'core']);
export const endpoint = z.enum(['pr', 'merge']);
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

export function summarize(items: Goal[]) {
  const seen = new Set<string>();
  const rows = items.map(item => {
    if (seen.has(item.id)) throw new Error('Duplicate goal ID in batch.');
    seen.add(item.id);
    const human = item.events.filter(e => interventions.some(i => i === e)).length;
    const stopped = item.events.findLast(e => ['timeout', 'cancelled', 'reverted'].includes(e));
    const evidence = item[item.target];
    // A fresh PR run resolves the old block, even if main has not run yet.
    const blocked = !item.pr && item.events.includes('blocked');
    const status = stopped ?? (evidence ? 'verified' : blocked ? 'blocked' : 'pending');
    return {
      id: item.id, kind: item.kind, target: item.target, status, human,
      pr: item.pr, merge: item.merge,
      retries: item.events.filter(e => e === 'retry').length,
      conflicts: item.events.filter(e => e === 'conflict').length,
      minutes: evidence ? Math.round((Date.parse(evidence.at) - Date.parse(item.started)) / 60000) : null,
    };
  });
  const verified = rows.filter(row => row.status === 'verified');
  const unattended = verified.filter(row => row.human === 0).length;
  const cohorts = new Set(rows.map(row => row.kind + '/' + row.target));
  return {
    total: rows.length, verified: verified.length, unattended,
    cohorts: [...cohorts],
    unattendedRate: cohorts.size === 1 ? unattended / rows.length : null,
    interventions: rows.reduce((n, row) => n + row.human, 0), rows,
  };
}
