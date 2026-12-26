import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { digest } from '../migration/parse';
import {
  candidateSchema,
  triageReceipt,
  holdSchema,
  runSchema,
  windowSchema,
  type Feed,
  type Window,
  type Run,
  type Observation,
} from '../../schemas/intake';
import { collect, type Batch } from './collect';
import type { Read } from './http';

const checkpoint = z.strictObject({
  failures: z.int().nonnegative(),
  through: z.iso.date().optional(),
  window: windowSchema.optional(),
  etag: z.string().optional(),
  note: z.string().optional(),
});
const stateSchema = z.strictObject({
  version: z.literal(1),
  sources: z.record(z.string(), checkpoint),
  decisions: z.array(triageReceipt).optional(),
  candidates: z.record(z.string(), candidateSchema),
  holds: z.array(holdSchema),
  runs: z.array(runSchema),
});
export type State = z.infer<typeof stateSchema>;
export const emptyState = (): State => ({ version: 1, sources: {}, candidates: {}, holds: [], runs: [] });

export function identity(row: Observation) {
  return digest(JSON.stringify([row.feed, row.nativeId]));
}

export function readState(dir: string): State {
  const file = join(dir, 'state.json');
  if (!existsSync(file)) return emptyState();
  const state = stateSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  for (const [key, candidate] of Object.entries(state.candidates)) {
    if (candidate.id !== key || identity(candidate.revisions[0]) !== key)
      throw Error('Candidate identity mismatch');
  }
  return state;
}

export function saveState(dir: string, state: State) {
  const text = JSON.stringify(stateSchema.parse(state), null, 2) + '\n';
  const temp = join(dir, randomUUID() + '.tmp');
  writeFileSync(temp, text, { flag: 'wx', mode: 0o600 });
  renameSync(temp, join(dir, 'state.json'));
}

export async function withState<T>(
  dir: string,
  dryRun: boolean,
  action: (state: State, save: () => void) => Promise<T>,
) {
  if (dryRun) return action(readState(dir), () => {});
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lock = join(dir, 'writer.lock');
  writeFileSync(lock, String(process.pid), { flag: 'wx' });
  try {
    const state = readState(dir);
    return await action(state, () => saveState(dir, state));
  } finally {
    unlinkSync(lock);
  }
}

export function applyBatch(state: State, feed: string, batch: Batch, at: string) {
  const rows = new Map<string, Observation>();
  for (const item of batch.rows) {
    const key = identity(item);
    if (item.feed !== feed) throw Error('Mismatched source');
    const incoming = rows.get(key);
    const stored = state.candidates[key]?.revisions.at(-1);
    // arXiv may send older revisions after a more recent version. Within one
    // response take the highest revision, never rewind an existing record.
    const rank = (o: Observation) => BigInt(o.upstreamVersion!.slice(1));
    if (stored?.upstreamVersion && (!item.upstreamVersion || rank(item) < rank(stored))) continue;
    if (incoming?.upstreamVersion && item.upstreamVersion && rank(incoming) !== rank(item)) {
      if (rank(item) > rank(incoming)) rows.set(key, item);
      continue;
    }
    if (incoming && incoming.fingerprint !== item.fingerprint)
      throw Error('Conflicting source identity in one response');
    rows.set(key, item);
  }
  let added = 0,
    revised = 0;
  for (const [id, item] of rows) {
    const previous = state.candidates[id];
    if (!previous) {
      state.candidates[id] = {
        id,
        feed,
        firstSeen: at,
        lastSeen: at,
        status: 'pending',
        revisions: [item],
        revisionTimes: [at],
      };
      added++;
    } else {
      previous.lastSeen = at;
      if (previous.revisions.at(-1)!.fingerprint !== item.fingerprint) {
        // An old lastSeen might be a duplicate poll. Only the original
        // firstSeen and the newly observed revision have reliable timestamps.
        previous.revisionTimes ??= previous.revisions.map((_, i) => (i === 0 ? previous.firstSeen : null));
        previous.revisionTimes.push(at);
        previous.revisions.push(item);
        revised++;
      }
    }
  }
  // A title alone cannot clear an unresolved item. Keep unkeyed holds for review.
  state.holds = state.holds.filter((h) => !h.identity || h.feed !== feed || !rows.has(h.identity));
  for (const item of batch.holds) {
    if (
      !state.holds.some(
        (h) =>
          h.feed === item.feed &&
          h.identity === item.identity &&
          h.title === item.title &&
          h.reason === item.reason,
      )
    )
      state.holds.push(item);
  }
  return { added, revised };
}

// A failed feed has no effects on candidates or the last successful window.
// Save after each source so interruption only costs the unfinished source.
export async function runCollection(
  feeds: Feed[],
  window: Window,
  read: Read,
  state: State,
  save: () => void,
  options: { dryRun: boolean; resume?: boolean; now?: string; mode?: Run['mode'] },
) {
  const at = options.now ?? new Date().toISOString();
  const run: Run = {
    window: windowSchema.parse(window),
    at,
    dryRun: options.dryRun,
    sources: [],
    mode: options.resume ? 'resume' : (options.mode ?? 'manual'),
    plannedDate: new Date(Date.parse(at) + 8 * 3600000).toISOString().slice(0, 10),
    modelCalls: 0,
    machineCost: null,
  };
  state.runs.push(run);
  state.runs = state.runs.slice(-100);
  for (const feed of feeds) {
    const previous = state.sources[feed.id] ?? { failures: 0 };
    const start = performance.now();
    const zero = { feed: feed.id, elapsedMs: 0, observed: 0, added: 0, revised: 0, held: 0 };
    if (!feed.enabled || (!options.resume && previous.failures >= feed.pauseAfter)) {
      run.sources.push({
        ...zero,
        result: 'paused',
        note: feed.enabled ? 'Failure threshold reached' : 'Disabled',
      });
      save();
      continue;
    }
    const same = previous.window?.since === window.since && previous.window?.until === window.until;
    try {
      const batch = await collect(feed, window, read, same ? previous.etag : undefined);
      const counts = applyBatch(state, feed.id, batch, at);
      const note = batch.unchanged ? previous.note : batch.note;
      const through = previous.through && previous.through > window.until ? previous.through : window.until;
      state.sources[feed.id] = batch.incomplete
        ? { failures: 0, through: previous.through, note }
        : { failures: 0, through, window, etag: batch.etag, note };
      run.sources.push({
        ...zero,
        ...counts,
        observed: batch.rows.length,
        held: batch.holds.length,
        note,
        result: batch.unchanged ? 'unchanged' : batch.rows.length || batch.holds.length ? 'ok' : 'empty',
      });
    } catch (error) {
      state.sources[feed.id] = { ...previous, failures: previous.failures + 1 };
      // Never persist exception messages from a remote response or decoder.
      const status = error instanceof Error && /^HTTP \d{3}( Retry-After \d{1,10})?$/.test(error.message);
      const note = status
        ? error.message
        : error instanceof SyntaxError
          ? 'Invalid response syntax'
          : error instanceof z.ZodError
            ? 'Invalid metadata or date'
            : error instanceof Error && error.message.startsWith('Empty ')
              ? 'Empty upstream feed or listing'
              : error instanceof Error && error.name === 'TimeoutError'
                ? 'Request timed out'
                : 'Fetch or parse failed';
      run.sources.push({ ...zero, result: 'failed', note });
    }
    run.sources.at(-1)!.elapsedMs = Math.round(performance.now() - start);
    save();
  }
  return runSchema.parse(run);
}
