// This module is checked out from protected main. It never imports a
// candidate module, accepts log instructions or executes repository scripts.
import { passedPreview } from './preview-jobs.ts';
import { fullSha, onlyMaterial, operator, positive, read, repo, requireState,
  squash, verifyLive, verifyOperator } from './authority.ts';
import { pair, reviewPair } from './engineering-review.ts';
import { appendFileSync } from 'node:fs';
import { currentRequest } from './maintenance.ts';
import { authorizeCategory, inventoryOnly, replayOnly, reviewInventory, reviewReplay } from './automation-policy.ts';

export type Ticket = {
  repository: string; target: string; pr: number; base: string; head: string;
  preview: number; review: number; expiresAt: number;
};

export function parseTicket(raw: string, base: string, now = Date.now()): Ticket {
  const t = JSON.parse(raw);
  requireState(Object.keys(t).sort().join() === 'base,expiresAt,head,pr,preview,repository,review,target' &&
    t.repository === repo && t.target === 'main' && positive(t.pr) && fullSha(base) &&
    t.base === base && fullSha(t.head) && t.head !== base && positive(t.preview) &&
    positive(t.review) && t.review !== t.preview && positive(t.expiresAt) &&
    t.expiresAt > now && t.expiresAt <= now + 10 * 60_000, 'Expired or invalid authorization');
  return t;
}

type Ref = { repo: { full_name: string }; ref: string; sha: string };
type Pull = {
  number: number; state: string; draft: boolean; user: { id: number }; base: Ref; head: Ref;
  changed_files: number; mergeable: boolean; merge_commit_sha: string;
};
type File = { filename: string; previous_filename?: string; status: string };
type Run = {
  id: number; path: string; event: string; head_sha: string; display_title: string;
  check_suite_id: number; run_attempt: number; status: string; conclusion: string;
  created_at: string; updated_at: string; head_branch: string;
  pull_requests: { number: number; base: Ref; head: Ref }[];
};
type Job = { id: number; name: string; conclusion: string; steps: {name: string; conclusion: string}[] };
type Check = {
  id: number; app: { id: number }; head_sha: string; check_suite: { id: number };
  name: string; conclusion: string; status: string;
};

export function bindPull(t: Ticket, p: Pull, now = Date.now(), autonomous = false) {
  requireState(t.expiresAt > now && p.number === t.pr && p.state === 'open' && p.draft === false &&
    p.user.id === (autonomous ? 373065434 : operator) && p.base.repo.full_name === repo && p.head.repo.full_name === repo &&
    p.base.ref === 'main' && p.base.sha === t.base && p.head.sha === t.head &&
    /^dev\/[a-z][a-z0-9-]{0,63}$/.test(p.head.ref) && p.mergeable === true &&
    fullSha(p.merge_commit_sha), 'PR identity, state or revision changed');
}

export function engineeringFiles(count: number, files: File[]) {
  const match = pair(count, files);
  requireState(match, 'Outside exact engineering pilot');
  return match;
}

function verified(run: Run, id: number, path: string, event: string, sha: string, now: number) {
  const age = now - Date.parse(run.created_at);
  requireState(run.id === id && run.path === '.github/workflows/' + path &&
    run.event === event && run.head_sha === sha && run.status === 'completed' &&
    run.conclusion === 'success' && run.run_attempt === 1 && age >= 0 && age <= 2 * 60 * 60_000,
    'Missing, stale or unsuccessful evidence');
}

function successfulJob(jobs: Job[], name: string, step: string) {
  const [job] = jobs;
  requireState(jobs.length === 1 && positive(job.id) && job.name === name && job.conclusion === 'success' &&
    job.steps.filter(s => s.name === step).length === 1 &&
    job.steps.some(s => s.name === step && s.conclusion === 'success'), 'Missing required execution');
  return job;
}

export function verifyEvidence(t: Ticket, preview: Run, review: Run, jobs: Job[],
  independent: Job[], checks: Check[], now = Date.now()) {
  verified(preview, t.preview, 'check.yml', 'pull_request', t.head, now);
  verified(review, t.review, 'diagnose.yml', 'workflow_run', t.base, now);
  const [pr] = preview.pull_requests;
  requireState(preview.pull_requests.length === 1 && pr.number === t.pr &&
    pr.base.sha === t.base && pr.base.ref === 'main' && pr.head.sha === t.head &&
    review.head_branch === 'main' && review.display_title === 'Review preview ' + t.preview + ' attempt 1' &&
    Date.parse(review.created_at) >= Date.parse(preview.created_at), 'Review does not cover this preview');
  const job = passedPreview(jobs);
  requireState(job && positive(job.id), 'Missing or ambiguous preview execution');
  successfulJob(independent, 'diagnose', 'Report failure category or verify protected associations');
  successfulJob(independent, 'diagnose', 'Inspect new engineering tools and paired tests from trusted main');
  const [check] = checks;
  requireState(checks.length === 1 && check.name === 'preview' && check.id === job.id &&
    check.app.id === 15368 && positive(preview.check_suite_id) && check.check_suite.id === preview.check_suite_id &&
    check.head_sha === t.head && check.status === 'completed' && check.conclusion === 'success',
    'Wrong or ambiguous check source');
}

function jobs(id: number): Job[] {
  const page = read('actions/runs/' + id + '/attempts/1/jobs?per_page=100');
  requireState(page.total_count === page.jobs.length, 'Incomplete job list');
  return page.jobs;
}

function inspect(t: Ticket, operation: string, autonomous: boolean) {
  const path = 'pulls/' + t.pr;
  const p: Pull = read(path);
  bindPull(t, p, Date.now(), autonomous);
  const files: File[] = read(path + '/files?per_page=100');
  if (operation === 'exact') reviewPair(engineeringFiles(p.changed_files, files), t.head);
  else requireState(((operation === 'inventory' && inventoryOnly(files, p.changed_files)) ||
    (operation === 'replay' && replayOnly(files, p.changed_files))) &&
    p.head.ref === 'dev/agent-' + operation + '-' + t.base.slice(0, 12), 'Outside category scope');
  const merge = read('commits/pull/' + t.pr + '/merge');
  requireState(merge.sha === p.merge_commit_sha && merge.parents.length === 2 &&
    merge.parents[0].sha === t.base && merge.parents[1].sha === t.head, 'Stale merge tree');
  const preview = read('actions/runs/' + t.preview);
  const review = read('actions/runs/' + t.review);
  const checks = read('commits/' + t.head + '/check-runs?check_name=preview&filter=latest&per_page=100');
  requireState(checks.total_count === 1, 'Ambiguous preview');
  verifyEvidence(t, preview, review, jobs(t.preview), jobs(t.review), checks.check_runs);
  const history: { state: string }[] = read(path + '/reviews?per_page=100');
  requireState(history.length < 100 && history.every(item =>
    ['APPROVED', 'COMMENTED', 'DISMISSED'].includes(item.state)), 'Outstanding review objection');
  const statuses = read('commits/' + t.head + '/status?per_page=100');
  requireState(statuses.total_count === 0, 'Unexpected commit status');
  if (operation === 'inventory' || operation === 'replay') {
    const proof = operation === 'replay' ? reviewReplay(t.base, t.head) : reviewInventory(t.base, t.head);
    const open: Pull[] = read('pulls?base=main&state=open&per_page=100');
    const queue = open.filter(item => item.head.repo?.full_name === repo && item.head.ref.startsWith('dev/agent-'));
    requireState(open.length < 100 && queue.length === 1 && queue[0].number === p.number &&
      queue[0].head.sha === t.head && queue[0].base.sha === t.base, 'Incomplete queue');
    const result = authorizeCategory({
      files, count: p.changed_files, active: read('actions/workflows/material-merge.yml').state === 'active',
      policy: process.env.GITHUB_SHA!, base: t.base, head: t.head, expiresAt: t.expiresAt,
      open: queue.length, ready: preview.conclusion === 'success', review: review.conclusion === 'success',
      checked: Date.now(),
    }, proof, operation);
    console.log(JSON.stringify(result));
  }
  return { tree: merge.commit.tree.sha, merge: merge.sha };
}

function execute(mode: string) {
  requireState(mode === 'preflight' || mode === 'merge', 'Unknown operation');
  const workflow = 'material-merge.yml';
  verifyOperator(workflow);
  const base = process.env.GITHUB_SHA!;
  const autonomous = process.env.OPERATION === 'maintain';
  let raw = process.env.TICKET;
  if (autonomous) {
    const current = currentRequest(base);
    if (!current && mode === 'preflight') {
      console.log('No verified maintenance request.');
      return;
    }
    requireState(current, 'Lost maintenance task');
    if (mode === 'preflight') raw = JSON.stringify(current);
    else {
      const original = parseTicket(raw!, base);
      requireState(current.head === original.head && current.pr === original.pr &&
        current.preview === original.preview && current.review === original.review, 'Task changed');
    }
  }
  const t = parseTicket(raw!, base);
  console.log('Checking PR ' + t.pr + ' at ' + t.head + ' against ' + t.base);
  const { tree, merge } = inspect(t, autonomous ? 'inventory' : process.env.OPERATION ?? '', autonomous);
  requireState(fullSha(tree), 'Missing test tree');
  if (mode === 'preflight') {
    appendFileSync(process.env.GITHUB_OUTPUT!, 'ticket=' + JSON.stringify(t) + '\nadmit=true\n');
    return;
  }
  onlyMaterial();
  verifyOperator(workflow);
  const current = read('pulls/' + t.pr);
  verifyLive(workflow);
  bindPull(t, current, Date.now(), autonomous);
  requireState(current.merge_commit_sha === merge, 'Stale merge tree');
  const merged = squash(t.pr, t.head);
  console.log('Merged ' + merged + '. Verify its separate main push run before recording delivery.');
  const commit = read('commits/' + merged);
  requireState(commit.parents.length === 1 && commit.parents[0].sha === t.base &&
    commit.commit.tree.sha === tree, 'Unexpected resulting tree');
}

if (import.meta.main) {
  try {
    execute(process.argv[2]);
  } catch (error) {
    const reasons = ['Expired or invalid authorization', 'PR identity, state or revision changed',
      'Outside exact engineering pilot', 'Missing, stale or unsuccessful evidence', 'Stale merge tree',
      'Review does not cover this preview', 'Missing required execution', 'Wrong or ambiguous check source',
      'Outstanding review objection', 'Unexpected commit status', 'GitHub refused merge',
      'Unconfirmed merge', 'Unexpected resulting tree', 'Cannot verify repository state'];
    console.error(error instanceof Error && reasons.includes(error.message) ? error.message :
      'Stopped. Verify the run, operator, evidence, protection, scope and current PR before resuming.');
    process.exitCode = 1;
  }
}
