// A narrow pilot. The candidate must differ only in tracked generator
// outputs. No PR code, logs, artifacts or job outputs enter the writer.
import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { commitRepair, fullSha, onlyMaterial, positive, read, requireState,
  requireTaskRules, verifyOperator } from './authority.ts';
import { matchRelease, parseRelease, type Release } from './branch-writer.ts';
import { allowedOutput } from './generated.ts';
import { failure, repair, type Step } from './repair.ts';

type Entry = { path: string; type: string; mode: string; size: number; sha: string };
type Tree = { truncated: boolean; tree: Entry[] };

function entries(tree: Tree) {
  requireState(tree.truncated === false, 'Incomplete file list');
  const files = new Map<string, Entry>();
  for (const entry of tree.tree) {
    if (entry.type === 'tree') continue;
    requireState(!files.has(entry.path) && fullSha(entry.sha), 'Invalid tree');
    files.set(entry.path, entry);
  }
  return files;
}

export function generatedDelta(release: Release, base: Tree, head: Tree) {
  const before = entries(base), after = entries(head);
  requireState(before.size === after.size, 'Unexpected file count');
  const changes: { original: Entry; candidate: Entry }[] = [];
  const kinds = new Set<string>();
  for (const [path, original] of before) {
    const candidate = after.get(path);
    requireState(candidate && original.mode === candidate.mode && original.type === candidate.type,
      'Changed path, type or mode');
    if (original.sha === candidate.sha) continue;
    const kind = allowedOutput(path, 'schema') ? 'schema' : allowedOutput(path, 'migration') ? 'migration' : null;
    requireState(kind && (release.scope === 'both' || release.scope === kind) && original.mode === '100644' &&
      original.type === 'blob' && [candidate, original].every(e => positive(e.size) && e.size <= 1024 * 1024),
      'Outside generated output scope');
    kinds.add(kind);
    changes.push({ original, candidate });
  }
  requireState(changes.length > 0 && kinds.size <= release.attempts, 'Empty or over budget');
  return changes;
}

type Preview = {
  id: number; run_attempt: number; event: string; head_sha: string; path: string; status: string; conclusion: string;
  pull_requests: { number: number; head: { sha: string }; base: { sha: string; ref: string } }[];
};

export function requireFailure(ticket: Release, runs: Preview[]) {
  const [run] = runs;
  requireState(runs.length === 1 && positive(run.id) && run.path === '.github/workflows/check.yml' &&
    run.run_attempt === 1 && run.event === 'pull_request' && run.head_sha === ticket.head && run.conclusion === 'failure' &&
    run.status === 'completed' && run.pull_requests.length === 1 &&
    run.pull_requests[0].number === ticket.pr && run.pull_requests[0].base.ref === 'main' &&
    run.pull_requests[0].base.sha === ticket.base && run.pull_requests[0].head.sha === ticket.head,
    'No matching failure');
  return run.id;
}

function guard(ticket: Release) {
  const claim = matchRelease(ticket, read('pulls/' + ticket.pr));
  requireState(read('git/ref/heads/' + claim).object.sha === ticket.head &&
    read('branches/main').commit.sha === ticket.base &&
    read('actions/workflows/material-writer.yml').state === 'active' && Date.now() < ticket.expiresAt,
    'Expired or revoked handoff');
}

function inspect(ticket: Release, claimed: boolean) {
  if (claimed) guard(ticket);
  else matchRelease(ticket, read('pulls/' + ticket.pr));
  requireTaskRules('dev/agent-' + ticket.task);
  const list = read('actions/workflows/check.yml/runs?event=pull_request&head_sha=' + ticket.head + '&per_page=2');
  const run = requireFailure(ticket, list.workflow_runs);
  const page = read('actions/runs/' + run + '/attempts/1/jobs');
  const job = page.jobs[0];
  requireState(page.total_count === 1 && job.name === 'preview' && job.conclusion === 'failure' &&
    job.steps.find((s: { conclusion: string }) => s.conclusion === 'failure')?.name === 'Run full preview checks',
    'First failure outside preview checks');
  const tree = (sha: string) => read('git/trees/' + sha + '?recursive=1');
  return generatedDelta(ticket, tree(ticket.base), tree(ticket.head));
}

function blob(entry: Entry) {
  const file = read('git/blobs/' + entry.sha);
  requireState(file.sha === entry.sha && file.encoding === 'base64' && file.size === entry.size, 'Unexpected blob');
  const bytes = Buffer.from(file.content, 'base64');
  requireState(bytes.length === entry.size, 'Truncated blob');
  return bytes;
}

const commands = { install: ['install', '--frozen-lockfile'], validate: ['validate'],
  schema: ['schema'], migration: ['migrate'], check: ['check'] };
function run(step: Step) {
  const result = spawnSync('pnpm', commands[step], {
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 150_000,
    env: { PATH: process.env.PATH, HOME: homedir(), CI: 'true', ASTRO_TELEMETRY_DISABLED: '1',
      SITE_BASE: '/material/', PLAYWRIGHT_CHANNEL: 'chrome' },
  });
  if (result.error || result.signal) return 'timeout';
  return result.status === 0 ? 'passed' : failure(step, result.stdout + '\n' + result.stderr);
}

function clean(base: string) {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' }).trim();
  requireState(git('rev-parse', 'HEAD') === base && !git('status', '--porcelain', '--untracked-files=all'),
    'Rebuilt output differs from protected main');
}

async function execute(mode: string) {
  const env = process.env;
  verifyOperator('material-writer.yml');
  const ticket = parseRelease(env.RELEASE!, env.GITHUB_SHA!);
  const changes = inspect(ticket, mode !== 'eligible');
  if (mode === 'eligible' || mode === 'preflight') return;
  if (mode === 'rebuild') {
    requireState(!env.APP_TOKEN && !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, 'Unexpected credential');
    clean(ticket.base);
    for (const { candidate } of changes) writeFileSync(candidate.path, blob(candidate));
    const attempts = await repair({
      scope: ticket.scope, maxRepairs: ticket.attempts === 1 ? 1 : 2, retryTransient: true,
      guard: () => requireState(Date.now() < ticket.expiresAt, 'Out of time'),
      run(step) {
        if (step === 'check') clean(ticket.base);
        return run(step);
      },
      record: attempt => console.log(attempt.step + ' ' + attempt.outcome),
    });
    requireState(attempts.length, 'Drift was not reproduced');
    clean(ticket.base);
    guard(ticket);
    return;
  }
  requireState(mode === 'publish', 'Unknown mode');
  onlyMaterial();
  // Re-read the known-good blobs. No bytes are supplied by the build job.
  const additions = changes.map(({ original }) => ({
    path: original.path, contents: blob(original).toString('base64'),
  }));
  guard(ticket);
  const sha = commitRepair(ticket.task, ticket.head, additions);
  const result = read('commits/' + sha);
  requireState(result.parents.length === 1 && result.parents[0].sha === ticket.head &&
    result.commit.tree.sha === read('commits/' + ticket.base).commit.tree.sha, 'Unexpected commit tree');
  console.log('Repaired ' + sha + '. Require new PR checks and independent review before delivery.');
}

if (import.meta.main) {
  execute(process.argv[2]).catch(() => {
    console.error('Stopped. Check the failed run, released scope, budget, reconstructed tree and current refs.');
    process.exitCode = 1;
  });
}
