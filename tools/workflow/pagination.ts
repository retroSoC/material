// Only read fixed repository routes. Page limits bound API work independently
// of the authorization limits on proposals and failed write attempts.
import { positive, read, requireState } from './authority.ts';

export type Reader = (path: string) => any;
const size = 100;
const maxPages = 100;

type PullRow = { number: number; created_at: string };

export function pullPages<T extends PullRow>(query: string, since: number, get: Reader = read): T[] {
  const rows: T[] = [];
  const seen = new Set<number>();
  let previous = Infinity;
  for (let page = 1; page <= maxPages; page++) {
    const batch: T[] = get('pulls?' + query + '&sort=created&direction=desc&per_page=100&page=' + page);
    requireState(Array.isArray(batch) && batch.length <= size, 'Invalid PR page');
    for (const pull of batch) {
      const created = Date.parse(pull.created_at);
      requireState(positive(pull.number) && !seen.has(pull.number) && Number.isFinite(created) &&
        created <= previous, 'Inconsistent PR history');
      previous = created;
      seen.add(pull.number);
      if (created >= since) rows.push(pull);
    }
    if (batch.length < size || previous < since) return rows;
  }
  throw new Error('Incomplete PR history');
}

type RunRow = { id: number; created_at: string };
const stamp = (second: number) => new Date(second * 1000).toISOString().replace('.000Z', 'Z');

// GitHub limits searches with filters to 1,000 runs. Split even an exact
// 1,000 at whole UTC seconds, then reconcile each child with its own count.
export function runPages<T extends RunRow>(route: string, from: number, until: number, get: Reader = read): T[] {
  const rows: T[] = [];
  const seen = new Set<number>();
  let requests = 0;
  function collect(lo: number, hi: number) {
    const range = encodeURIComponent(stamp(lo) + '..' + stamp(hi));
    const path = route + (route.includes('?') ? '&' : '?') + 'created=' + range + '&per_page=100&page=';
    const start = rows.length;
    let total = 0;
    for (let page = 1; ; page++) {
      requireState(++requests <= maxPages, 'Run query budget exhausted');
      const result = get(path + page);
      const batch: T[] = result.workflow_runs;
      requireState(Array.isArray(batch) && Number.isSafeInteger(result.total_count) &&
        result.total_count >= 0, 'Invalid run page');
      if (page === 1) {
        total = result.total_count;
        if (total >= 1000) {
          requireState(lo < hi, 'Too many runs in one second');
          const mid = Math.floor((lo + hi) / 2);
          collect(lo, mid);
          collect(mid + 1, hi);
          const count = rows.length - start;
          requireState(count === total || (total === 1000 && count >= total), 'Incomplete split history');
          return;
        }
      }
      requireState(result.total_count === total &&
        batch.length === Math.min(size, total - (rows.length - start)), 'Incomplete run page');
      for (const run of batch) {
        const time = Date.parse(run.created_at) / 1000;
        requireState(positive(run.id) && !seen.has(run.id) && time >= lo && time <= hi, 'Inconsistent run history');
        seen.add(run.id);
        rows.push(run);
      }
      if (rows.length - start === total) return;
    }
  }
  requireState(Number.isFinite(from) && Number.isFinite(until) && from <= until, 'Invalid window');
  collect(Math.floor(from / 1000), Math.floor(until / 1000));
  return rows;
}
