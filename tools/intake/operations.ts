import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { runSchema, type Feed, type Run } from '../../schemas/intake';
import { reader, type Read } from './http';
import { reviewStats } from './triage';
import { withState, readState, runCollection, type State } from './state';
import { analyze, referenceData } from './match';

const dayMs = 86400000;
export function offset(day: string, n: number) {
  return new Date(Date.parse(day) + n * dayMs).toISOString().slice(0, 10);
}
export const pilot = ['yosys-releases', 'xiangshan-blog', 'tiny-news', 'lowrisc-news'];

export function selectFeeds(feeds: Feed[], scope?: string) {
  if (scope === undefined) return feeds;
  const ids = scope === 'pilot' ? pilot : scope.split(',').map((id) => id.trim());
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !id || !feeds.some((f) => f.id === id && f.enabled))
  )
    throw Error('Explicit scope must contain unique, enabled feed IDs');
  return feeds.filter((f) => ids.includes(f.id));
}

const ledger = z.array(
  z.strictObject({
    scope: z.array(z.string()).optional(),
    run: runSchema.optional(),
    queue: z
      .strictObject({
        asOf: z.iso.datetime(),
        pending: z.int(),
        overdue: z.int(),
        unknown: z.int(),
        oldestWaitMs: z.number().nullable(),
        needsEvidence: z.int(),
        held: z.int(),
      })
      .optional(),
    date: z.iso.date(),
    at: z.iso.datetime(),
    elapsedMs: z.int().nonnegative(),
    failed: z.array(z.string()),
    held: z.int().nonnegative(),
    added: z.int().nonnegative(),
    revised: z.int().nonnegative(),
  }),
);
type Ledger = z.infer<typeof ledger>;
export function schedule(at: Date, days: Ledger, state: State, feeds: Feed[], stopped: boolean) {
  const local = new Date(at.getTime() + 8 * 3600000);
  const date = local.toISOString().slice(0, 10);
  const before = local.getUTCHours() < 8;
  const lastDue = date;
  const enabled = feeds.filter((f) => f.enabled);
  const daily = enabled.filter((f) => f.interval === 'daily');
  const logged = new Set(days.map((row) => row.date));
  // Legacy summaries covered the enabled registry. New runs track each feed.
  const today = days.filter((row) => row.date === date);
  const covered = new Set(
    today.flatMap((row) => row.run?.sources.map((s) => s.feed) ?? feeds.map((f) => f.id)),
  );
  const weekly = new Date(date).getUTCDay() === 1;
  const eligible = enabled.filter(
    (f) =>
      f.interval === 'daily' ||
      weekly ||
      !state.sources[f.id]?.through ||
      state.sources[f.id].through! <= offset(date, -7),
  );
  const due = eligible.filter((f) => !covered.has(f.id));
  const earliest = offset(date, weekly ? -29 : -6);
  // Report paused feeds, but do not let their stale cursor expand other requests.
  const runnable = due.filter((f) => (state.sources[f.id]?.failures ?? 0) < f.pauseAfter);
  const since = [earliest, ...runnable.map((f) => state.sources[f.id]?.through ?? earliest)].sort()[0];
  const missing: string[] = [];
  // Do not let a separate scope hide a missed daily pilot run. Count from
  // each feed's first inclusion, not before it was added to the trial.
  const missingByFeed: Record<string, string[]> = {};
  for (const feed of daily) {
    const selected = days.filter((row) => !row.scope || row.scope.includes(feed.id));
    if (!selected.length) continue;
    const observed = new Set(
      selected
        .filter((row) => !row.run || row.run.sources.some((s) => s.feed === feed.id))
        .map((row) => row.date),
    );
    for (let d = selected[0].date; d < lastDue; d = offset(d, 1)) {
      if (!observed.has(d)) (missingByFeed[feed.id] ??= []).push(d);
    }
  }
  missing.push(...new Set(Object.values(missingByFeed).flat().sort()));
  const reason = stopped
    ? 'paused'
    : before
      ? 'before-window'
      : logged.has(date) && !due.length
        ? 'already-recorded'
        : !due.length
          ? 'no-sources'
          : 'due';
  return {
    date,
    reason,
    missing,
    missingByFeed,
    due,
    eligible,
    runnable,
    window: { since, until: date },
    hour: '08:00 Asia/Shanghai',
  };
}

export function summarize(run: Run, date: string, elapsedMs: number): Ledger[number] {
  const sum = (field: 'added' | 'held' | 'revised') => run.sources.reduce((n, s) => n + s[field], 0);
  return {
    date,
    run,
    at: run.at,
    elapsedMs,
    failed: run.sources.filter((s) => ['failed', 'paused'].includes(s.result)).map((s) => s.feed),
    added: sum('added'),
    held: sum('held'),
    revised: sum('revised'),
  };
}
export async function tick(
  dir: string,
  feeds: Feed[],
  read: Read,
  at: Date,
  execute: boolean,
  scope?: string,
  mode: 'tick' | 'scheduled' | 'drill' = 'tick',
  refs?: ReturnType<typeof referenceData>,
) {
  const selected = selectFeeds(feeds, scope);
  const ids = selected.filter((f) => f.enabled).map((f) => f.id);
  const file = join(dir, 'operations.json');
  return withState(dir, !execute, async (state, save) => {
    const days = existsSync(file) ? ledger.parse(JSON.parse(readFileSync(file, 'utf8'))) : [];
    const plan = schedule(at, days, state, selected, existsSync(join(dir, 'STOP')));
    const summary = {
      date: plan.date,
      hour: plan.hour,
      reason: plan.reason,
      missing: plan.missing,
      missingByFeed: plan.missingByFeed,
      window: plan.window,
      mode,
      scope: ids,
      excluded: feeds.filter((f) => !ids.includes(f.id)).map((f) => f.id),
      eligible: plan.eligible.map((f) => f.id),
      paused: selected.filter((f) => (state.sources[f.id]?.failures ?? 0) >= f.pauseAfter).map((f) => f.id),
      runnable: plan.runnable.map((f) => f.id),
      sources: plan.due.map((f) => f.id),
      runs: days.length,
      history: days.slice(-14),
    };
    if (!execute || plan.reason !== 'due') return { summary, run: undefined };
    const start = Date.now();
    const run = await runCollection(plan.due, plan.window, read, state, save, {
      dryRun: false,
      mode,
      now: at.toISOString(),
    });
    const elapsed = Date.now() - start;
    const stats = refs && reviewStats(state, analyze(state, refs).groups, at);
    const queue = stats && {
      asOf: stats.asOf,
      pending: stats.pending,
      overdue: stats.overdue,
      unknown: stats.unknown,
      oldestWaitMs: stats.oldestWaitMs,
      needsEvidence: stats.needsEvidence,
      held: stats.held,
    };
    const next = ledger.parse([...days, { ...summarize(run, plan.date, elapsed), scope: ids, queue }]);
    const temp = file + '.' + randomUUID() + '.tmp';
    writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    renameSync(temp, file);
    return { summary, run };
  });
}

export function dispatchReview(state: State, now: Date) {
  const report = analyze(state);
  return reviewStats(state, report.groups, now);
}

export async function operate(dir: string, execute: boolean, scope?: string, scheduled = false) {
  const now = new Date();
  const refs = referenceData();
  const result = await tick(
    dir,
    refs.feeds,
    reader(),
    now,
    execute,
    scope,
    scheduled ? 'scheduled' : 'tick',
    refs,
  );
  const state = readState(dir);
  const queue = reviewStats(state, analyze(state, refs).groups, now);
  console.log(JSON.stringify({ ...result, queue }, null, 2));
  if (result.run?.sources.some((s) => s.result === 'paused' || s.result === 'failed')) process.exitCode = 1;
}
