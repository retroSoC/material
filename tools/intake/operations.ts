import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Feed, Run } from '../../schemas/intake';
import { reader, type Read } from './http';
import { sources } from './registry';
import { withState, readState, runCollection, identity, type State } from './state';
import { analyze } from './match';

const dayMs = 86400000;
export function offset(day: string, n: number) {
  return new Date(Date.parse(day) + n * dayMs).toISOString().slice(0, 10);
}
const ledger = z.array(
  z.strictObject({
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
  const logged = new Set(days.map((row) => row.date));
  const weekly = new Date(date).getUTCDay() === 1;
  const enabled = feeds.filter((f) => f.enabled);
  const due = enabled.filter(
    (f) =>
      f.interval === 'daily' ||
      weekly ||
      !state.sources[f.id]?.through ||
      state.sources[f.id].through! <= offset(date, -7),
  );
  const earliest = offset(date, weekly ? -29 : -6);
  // Report paused feeds, but do not let their stale cursor expand other requests.
  const runnable = due.filter((f) => (state.sources[f.id]?.failures ?? 0) < f.pauseAfter);
  const since = [earliest, ...runnable.map((f) => state.sources[f.id]?.through ?? earliest)].sort()[0];
  const missing: string[] = [];
  if (days.length)
    for (let d = days[0].date; d < lastDue; d = offset(d, 1)) {
      if (!logged.has(d)) missing.push(d);
    }
  const reason = stopped
    ? 'paused'
    : before
      ? 'before-window'
      : logged.has(date)
        ? 'already-recorded'
        : !due.length
          ? 'no-sources'
          : 'due';
  return { date, reason, missing, due, window: { since, until: date }, hour: '08:00 Asia/Shanghai' };
}

export function summarize(run: Run, date: string, elapsedMs: number): Ledger[number] {
  const sum = (field: 'added' | 'held' | 'revised') => run.sources.reduce((n, s) => n + s[field], 0);
  return {
    date,
    at: run.at,
    elapsedMs,
    failed: run.sources.filter((s) => ['failed', 'paused'].includes(s.result)).map((s) => s.feed),
    added: sum('added'),
    held: sum('held'),
    revised: sum('revised'),
  };
}
export async function tick(dir: string, feeds: Feed[], read: Read, at: Date, execute: boolean) {
  const file = join(dir, 'operations.json');
  return withState(dir, !execute, async (state, save) => {
    const days = existsSync(file) ? ledger.parse(JSON.parse(readFileSync(file, 'utf8'))) : [];
    const plan = schedule(at, days, state, feeds, existsSync(join(dir, 'STOP')));
    const summary = {
      date: plan.date,
      hour: plan.hour,
      reason: plan.reason,
      missing: plan.missing,
      window: plan.window,
      sources: plan.due.map((f) => f.id),
      runs: days.length,
      history: days.slice(-14),
    };
    if (!execute || plan.reason !== 'due') return { summary, run: undefined };
    const start = Date.now();
    const run = await runCollection(plan.due, plan.window, read, state, save, {
      dryRun: false,
      now: at.toISOString(),
    });
    const next = ledger.parse([...days, summarize(run, plan.date, Date.now() - start)]);
    const temp = file + '.' + randomUUID() + '.tmp';
    writeFileSync(temp, JSON.stringify(next, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    renameSync(temp, file);
    return { summary, run };
  });
}

export function dispatchReview(state: State, now: Date) {
  const report = analyze(state);
  const pending = report.groups.filter((g) => g.status === 'pending' && g.route !== 'known-source');
  const first = (entries: (typeof pending)[number]['entries']) =>
    entries.map((item) => state.candidates[identity(item)].firstSeen).sort()[0];
  const queued = pending
    .map((g) => ({
      id: g.id,
      route: g.route,
      priority:
        g.route === 'revision' ||
        g.entries.some((e) => /deadlin|closing|cancel|retract|withdraw|截止|取消|撤回/i.test(e.title))
          ? 0
          : 1,
      firstSeen: first(g.entries),
    }))
    .sort((a, b) => a.priority - b.priority || a.firstSeen.localeCompare(b.firstSeen));
  return {
    pending: queued.length,
    overdue: queued.filter((q) => now.getTime() - Date.parse(q.firstSeen) >= 2 * dayMs).length,
    suggested: queued.slice(0, 20),
    modelCalls: 0,
    held: state.holds.length,
  };
}

export async function operate(dir: string, execute: boolean) {
  const now = new Date();
  const result = await tick(dir, sources(), reader(), now, execute);
  console.log(JSON.stringify({ ...result, queue: dispatchReview(readState(dir), now) }, null, 2));
  if (result.run?.sources.some((s) => s.result === 'paused' || s.result === 'failed')) process.exitCode = 1;
}
