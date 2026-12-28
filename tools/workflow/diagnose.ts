// The hosted diagnostic runs from the default branch without installing PR
// dependencies. Keep this file executable by the repository's pinned Node.
import { execFileSync } from 'node:child_process';
import { historicalPreview, prerequisiteStep } from './preview-jobs.ts';
import { compareLinks, tables } from './associations.ts';

const repo = 'retroSoC/material';
const workflow = '.github/workflows/check.yml';
const advice = {
  access: 'Check token scope and repository policy before retrying.',
  network: 'Check runner connectivity. Only retry a confirmed transient failure.',
  browser: 'Check the configured browser and its installation on this runner.',
  dependencies: 'Check the pinned toolchain, frozen lockfile and dependency installation.',
  assertion: 'Reproduce the failing assertion on this revision. Preserve the expected behavior.',
  types: 'Reproduce with pnpm typecheck.',
  drift: 'Run pnpm validate and compare the generated outputs to their sources.',
  timeout: 'Check which step exceeded its budget and whether a local service was blocked.',
  checks: 'Inspect the first failing stage of pnpm check.',
  setup: 'Inspect checkout and environment setup.',
  unknown: 'The available evidence is insufficient. Inspect the run before taking action.',
};

type Step = { name: string; number?: number; conclusion: string };
type Job = { id: number; name: string; conclusion: string; steps: Step[] };
type Run = {
  id: number; path: string; event: string; head_sha: string; run_attempt: number;
  status: string; conclusion: string; pull_requests: { number: number; head?: {sha: string}; base?: {sha: string; ref: string} }[];
};

export function classify(step: string, log: string): keyof typeof advice {
  if (/permission denied|resource not accessible|insufficient permissions|HTTP 40[13]\b/i.test(log)) return 'access';
  if (/ECONNRESET|EAI_AGAIN|ENETUNREACH|ETIMEDOUT|socket hang up/i.test(log)) return 'network';
  if (/playwright install|chrome --version|preview environment/i.test(step) ||
      /executable doesn.t exist|browserType\.launch/i.test(log)) return 'browser';
  if (/pnpm install|install locked dependencies|install pinned pnpm/i.test(step)) return 'dependencies';
  if (/schema\.json is stale|Run pnpm migrate, then review/i.test(log)) return 'drift';
  if (/AssertionError|expect\(.*?\)\.|Test Files\s+\d+ failed/i.test(log)) return 'assertion';
  if (/error TS\d+|\berror ts\(\d+\)/i.test(log)) return 'types';
  if (step === prerequisiteStep || /pnpm check|full preview checks|check types|run unit tests|validate data and build the draft|run browser tests/i.test(step)) return 'checks';
  if (/checkout|setup-node|set up job/i.test(step)) return 'setup';
  return 'unknown';
}

export function diagnostic(run: Run, jobs: Job[], failedLog: (id: number) => string) {
  if (run.path !== workflow || run.status !== 'completed' ||
      !/^[a-f0-9]{40}$/.test(run.head_sha) || !['failure', 'timed_out'].includes(run.conclusion)) {
    throw new Error('Expected a completed, failed Material preview run.');
  }
  const previews = jobs.filter(job => job.name === 'preview');
  if (previews.length !== 1) throw new Error('Expected exactly one preview job.');
  const [gate] = previews;
  const upstream = jobs.filter(j => ['quality', 'browser_1', 'browser_2'].includes(j.name) &&
    ['failure', 'timed_out'].includes(j.conclusion));
  // Inspect an upstream log only when a unique failing job explains the gate.
  const job = upstream.length === 1 && gate.steps.some(s => s.name === prerequisiteStep && s.conclusion === 'failure')
    ? upstream[0] : gate;
  const failures = job.steps.filter(step => step.conclusion === 'failure');
  const [failed] = failures;
  // --log-failed combines all failed steps. A cleanup error must not cause a
  // retry recommendation for an earlier assertion.
  const label = run.conclusion === 'timed_out' || job.conclusion === 'timed_out' ? 'timeout'
    : failed ? classify(failed.name, failures.length === 1 ? failedLog(job.id) : '') : 'unknown';
  // Never interpolate PR text, step names, paths or log lines into Markdown.
  const pr = run.pull_requests.length === 1 ? run.pull_requests[0].number : null;
  const scope = run.event === 'pull_request' && Number.isSafeInteger(pr) ? 'pr-' + pr : 'run-' + run.id;
  const key = [scope, run.head_sha, label].join('/');
  const step = failed ? 'step ' + (Number.isSafeInteger(failed.number) ? failed.number : job.steps.indexOf(failed) + 1)
    : 'no failed step reported';
  return { key, label, step: job === gate ? step : job.name + ' ' + step, advice: advice[label] };
}

function gh(...args: string[]) {
  return execFileSync('gh', args, { encoding: 'utf8', timeout: 30_000, maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GH_PROMPT_DISABLED: '1' } });
}

export function reviewRefs(run: Run, trustedBase: string) {
  const [pr] = run.pull_requests;
  if (run.path !== workflow || run.status !== 'completed' || run.event !== 'pull_request' ||
      run.conclusion !== 'success' || !/^[0-9a-f]{40}$/.test(trustedBase) ||
      !/^[0-9a-f]{40}$/.test(run.head_sha) || run.pull_requests.length !== 1 ||
      !Number.isSafeInteger(pr.number) || pr.number < 1 || pr.base?.ref !== 'main' ||
      pr.base.sha !== trustedBase || pr.head?.sha !== run.head_sha) {
    throw new Error('Cannot match the tested PR to the trusted main revision.');
  }
  return { base: trustedBase, head: run.head_sha, number: pr.number };
}

export function verifiedMerge(refs: ReturnType<typeof reviewRefs>, jobs: Job[],
  merge: { sha: string; parents: string[] }) {
  if (!historicalPreview(jobs) ||
      !/^[0-9a-f]{40}$/.test(merge.sha) || merge.parents.length !== 2 ||
      merge.parents[0] !== refs.base || merge.parents[1] !== refs.head) {
    throw new Error('Missing preview execution or stale PR merge tree.');
  }
  return merge.sha;
}

function reviewAssociations(run: Run, jobs: Job[]) {
  const refs = reviewRefs(run, process.env.GITHUB_SHA ?? gh('api',
    'repos/' + repo + '/commits/main', '--jq', '.sha').trim());
  const merge = verifiedMerge(refs, jobs, JSON.parse(gh('api',
    'repos/' + repo + '/commits/pull/' + refs.number + '/merge', '--jq', '{sha,parents:[.parents[].sha]}')));
  const lines = ['### Baseline preview links', '', `Base ${refs.base} · PR head ${refs.head} · merge ${merge}`, ''];
  for (const table of tables) {
    const path = 'repos/' + repo + '/contents/data/library/' + table + '.jsonl?ref=';
    const read = (sha: string) => gh('api', path + sha, '-H', 'Accept: application/vnd.github.raw+json');
    const { retained, added } = compareLinks(table, read(refs.base), read(merge));
    lines.push(`- ${table} · ${retained} retained · ${added} new`);
  }
  return lines.join('\n');
}

export function diagnose(ids: string[]) {
  if (!ids.length || ids.some(id => !/^[1-9]\d{0,15}$/.test(id))) throw new Error('Provide numeric run IDs.');
  const messages = new Map<string, string>();
  for (const id of new Set(ids)) {
    const path = 'repos/' + repo + '/actions/runs/' + id;
    const run: Run = JSON.parse(gh('api', path));
    if (String(run.id) !== id || !Number.isSafeInteger(run.run_attempt)) throw new Error('Unexpected run metadata.');
    const page = JSON.parse(gh('api', path + '/attempts/' + run.run_attempt + '/jobs?per_page=100'));
    if (page.jobs.length !== page.total_count) throw new Error('Incomplete job list.');
    if (run.conclusion === 'success') {
      messages.set(id, reviewAssociations(run, page.jobs));
      continue;
    }
    const finding = diagnostic(run, page.jobs, jobId => {
      try {
        return gh('run', 'view', id, '--repo', repo, '--attempt', String(run.run_attempt),
          '--job', String(jobId), '--log-failed').replace(/\x1b\[[0-9;]*m/g, '');
      } catch {
        return ''; // Expired or oversized logs still allow step-level diagnosis.
      }
    });
    const url = 'https://github.com/' + repo + '/actions/runs/' + id + '/attempts/' + run.run_attempt;
    messages.set(finding.key, `- [${finding.label}](${url}) · ${finding.step} · ${finding.key}\n  ${finding.advice}`);
  }
  return ['## Preview evidence', '', ...messages.values()].join('\n');
}

if (import.meta.main) {
  try {
    console.log(diagnose(process.argv.slice(2)));
  } catch {
    // Errors from the CLI can contain untrusted response bodies.
    console.error('Preview evidence incomplete. Check the run, current base, read access and association changes.');
    process.exitCode = 1;
  }
}
