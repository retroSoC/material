// Operational metadata only. Do not read event bodies, logs, prompts, local
// cohorts or model credentials. Durations are elapsed time, never charges.
import { execFileSync } from 'node:child_process';
import { fullSha, positive, read, repo, requireState } from './authority.ts';

type Record = {
  id: number; path: string; created_at: string; run_started_at: string; updated_at: string;
  status: string; conclusion: string | null; run_attempt: number;
};
const day = 86400000;
const paths = ['check', 'diagnose', 'inspect', 'material-writer', 'material-merge'];
export function weekly(runs: Record[], now: number, truncated: boolean, reportingRun?: number) {
  const seen = new Set<number>();
  const row = () => ({ runs: 0, errors: 0, cancelled: 0, skipped: 0, retries: 0, pending: 0, seconds: 0 });
  const rows = paths.map(name => ({ name, current: row(), previous: row() }));
  for (const run of runs) {
    if (run.id === reportingRun) continue;
    const age = now - Date.parse(run.created_at);
    const target = rows.find(r => run.path === '.github/workflows/' + r.name + '.yml');
    if (!target || age < 0 || age >= 14 * day) continue;
    requireState(Number.isFinite(age) && positive(run.run_attempt) && positive(run.id), 'Invalid run');
    if (seen.has(run.id)) continue;
    seen.add(run.id);
    const group = age < 7 * day ? target.current : target.previous;
    group.runs++;
    group.retries += run.run_attempt - 1;
    if (run.status !== 'completed') { group.pending++; continue; }
    if (!run.conclusion) {
      group.pending++;
      truncated = true;
      continue;
    }
    if (run.conclusion === 'skipped') { group.skipped++; continue; }
    if (run.conclusion === 'cancelled') group.cancelled++;
    else if (run.conclusion !== 'success') group.errors++;
    const ms = Date.parse(run.updated_at) - Date.parse(run.run_started_at);
    if (Number.isFinite(ms) && ms >= 0) group.seconds += Math.round(ms / 1000);
    else truncated = true;
  }
  return { truncated, rows };
}

export function summary(report: ReturnType<typeof weekly>, skills: string) {
  requireState(fullSha(skills), 'Unversioned skills');
  const lines = ['### Weekly engineering review', '', 'Skill tree `' + skills + '`', '',
    'Most recent seven days and preceding seven days by run creation time. Seconds cover the last visible attempt and are not billed minutes.',
    '', '| Workflow | Runs now / prior | Errors now / prior | Cancelled | Skipped | Pending | Retries | Seconds now / prior |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const { name, current: a, previous: b } of report.rows) {
    lines.push('| ' + [name, a.runs + ' / ' + b.runs, a.errors + ' / ' + b.errors, a.cancelled,
      a.skipped, a.pending, a.retries, a.seconds + ' / ' + b.seconds].join(' | ') + ' |');
  }
  if (report.truncated) lines.push('', 'Incomplete evidence. Do not use these counts for a promotion decision.');
  if (report.rows.some(r => r.current.errors > 0 && r.name.startsWith('material-'))) {
    lines.push('', 'Review authority failures and expected refusal drills before increasing automation.');
  }
  return lines.join('\n');
}

function run() {
  const env = process.env;
  requireState(env.GITHUB_REPOSITORY === repo && env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_RUN_ATTEMPT === '1' && fullSha(env.GITHUB_SHA), 'Unexpected environment');
  const now = Date.now();
  if (env.GITHUB_EVENT_NAME === 'schedule' && new Date(now).getUTCDay() !== 1) return;
  requireState(env.GITHUB_EVENT_NAME === 'schedule' || env.GITHUB_EVENT_NAME === 'workflow_dispatch',
    'Unexpected event');
  const since = encodeURIComponent('>=' + new Date(now - 14 * day).toISOString().slice(0, 10));
  const runs: Record[] = [];
  let total = 0;
  for (let page = 1; page <= 5; page++) {
    const result = read('actions/runs?per_page=100&created=' + since + '&page=' + page);
    total = result.total_count;
    runs.push(...result.workflow_runs);
    if (runs.length >= total) break;
  }
  const tree = execFileSync('git', ['rev-parse', 'HEAD:.agents/skills'], { encoding: 'utf8', stdio: 'pipe' }).trim();
  const id = Number(env.GITHUB_RUN_ID);
  requireState(positive(id), 'Invalid reporting run');
  const report = weekly(runs, now, new Set(runs.map(r => r.id)).size !== total, id);
  console.log(summary(report, tree));
}

if (import.meta.main) {
  try { run(); } catch {
    console.error('Weekly review unavailable. Check read access, run metadata and the protected checkout.');
    process.exitCode = 1;
  }
}
