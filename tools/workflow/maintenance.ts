// A single pre-authorized, non-executable target. No untrusted issue text,
// model output or candidate code can supply a branch, path or command.
import { passedPreview } from './preview-jobs.ts';
import { pullPages, runPages, type Reader } from './pagination.ts';
import { appendFileSync } from 'node:fs';
import { fullSha, operator, positive, read, repo, requireState, verifyOperator, verifyLive,
  onlyMaterial, createTaskRef, commitRepair, requireTaskRules, openInventory, readyInventory } from './authority.ts';
import { report, reportPath, reviewInventory } from './automation-policy.ts';

const bot = 373065434;
const writer = 'material-writer.yml';
const merger = 'material-merge.yml';

export function weeklyDecision(input: {
  baseline: boolean; pending: number; recent: number; duplicate: boolean; drift: boolean;
  failure: boolean; budget: number;
}) {
  if (input.baseline !== true || input.failure !== false) return 'investigate';
  if (input.drift !== true) return 'current';
  if (input.pending !== 0 || input.duplicate !== false) return 'claimed';
  if (input.recent !== 0 || input.budget !== 1) return 'budget';
  return 'refresh';
}

export function rankSignals(signals: {
  area: 'preview' | 'inventory' | 'contention'; impact: number; events: number; minutes: number;
}[]) {
  return signals.filter(s => s.events > 0 && s.impact > 0 && s.minutes > 0)
    .sort((a, b) => b.impact * b.events / b.minutes - a.impact * a.events / a.minutes).map(s => s.area);
}

function baseline(sha: string) {
  const runs = read('actions/workflows/check.yml/runs?event=push&branch=main&head_sha=' + sha + '&per_page=2');
  const run = runs.workflow_runs[0];
  if (runs.total_count !== 1 || run?.head_sha !== sha || run.path !== '.github/workflows/check.yml' ||
      run.event !== 'push' || run.conclusion !== 'success' || run.status !== 'completed' || !positive(run.id) ||
      !positive(run.run_attempt)) return false;
  const jobs = read('actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100');
  return jobs.total_count === jobs.jobs.length && !!passedPreview(jobs.jobs);
}

type Pull = {
  number: number; state: string; draft: boolean; node_id: string; created_at: string;
  user: {id: number}; head: {ref: string; sha: string; repo: {full_name: string}};
  base: {ref: string; sha: string};
};
export function queue(get: Reader = read) {
  const scan = () => pullPages<Pull>('base=main&state=open', 0, get);
  const open = scan();
  // A closed PR can shift an unread entry onto the preceding page without
  // producing a duplicate. Require a stable list across multi-page reads.
  if (open.length >= 100) {
    const again = scan();
    requireState(open.length === again.length && open.every((p, i) =>
      p.number === again[i].number && p.head.sha === again[i].head.sha &&
      p.base.sha === again[i].base.sha && p.head.ref === again[i].head.ref &&
      p.head.repo?.full_name === again[i].head.repo?.full_name), 'Queue changed during pagination');
  }
  requireState(open.every(p => p.state === 'open' && p.base.ref === 'main' &&
    typeof p.head.ref === 'string' && (!p.head.ref.startsWith('dev/agent-') ||
      !!p.head.repo?.full_name)), 'Invalid queue');
  return open.filter(p => p.head.repo?.full_name === repo && p.head.ref.startsWith('dev/agent-'));
}

export function recentCount(now = Date.now(), get: Reader = read) {
  const recent = pullPages<Pull>('state=all', now - week, get);
  requireState(recent.every(p => positive(p.user?.id)), 'Missing PR author');
  return recent.filter(p => p.user.id === bot).length;
}

function branch(base: string) { return 'dev/agent-inventory-' + base.slice(0, 12); }
const week = 7 * 86400000;
export function consumedWrite(jobs: Job[]) {
  return jobs.some(job => job.name === 'maintenance' &&
    job.steps.some(s => s.name === 'Reserve a unique branch and publish verified inventory' && s.conclusion !== 'skipped'));
}

function attempts(id: number, get: Reader = read): Job[] {
  requireState(positive(id), 'Invalid attempt');
  const page = get('actions/runs/' + id + '/attempts/1/jobs?per_page=100');
  requireState(page.total_count === page.jobs.length, 'Partial attempts');
  return page.jobs;
}

export function usedBudget(now: number, current: number, get: Reader = read) {
  const since = now - week;
  const runs = runPages<Origin>('actions/workflows/' + writer + '/runs', since, now, get);
  requireState(positive(current) && runs.every(r => typeof r.display_title === 'string'), 'Incomplete budget');
  const history = runs.filter(run => run.id !== current &&
    run.display_title === 'Material writer - maintain' && Date.parse(run.created_at) >= since);
  requireState(history.length <= 12, 'Excessive dispatches');
  return history.some(run => {
    if (run.status !== 'completed') return true;
    const jobs = attempts(run.id, get).filter(j => j.name === 'maintenance');
    requireState(jobs.length === 1, 'Missing maintenance job');
    if (jobs[0].conclusion === 'skipped') return false;
    requireState(jobs[0].steps.some(s => s.name === 'Reserve a unique branch and publish verified inventory'),
      'Missing reservation evidence');
    return consumedWrite(jobs);
  });
}

function planned(base: string) {
  const target = branch(base);
  const { old, expected } = report(base);
  const pending = queue().length;
  const now = Date.now();
  const recent = recentCount(now) || Number(usedBudget(now, Number(process.env.GITHUB_RUN_ID)));
  const duplicate = read('git/matching-refs/heads/' + target).length > 0;
  const runs = runPages<Origin>('actions/workflows/' + writer + '/runs?head_sha=' + base, 0, Date.now());
  const failure = runs.some(r =>
    r.display_title === 'Material writer - maintain' && ['failure', 'cancelled', 'timed_out'].includes(r.conclusion));
  const healthy = baseline(base);
  const drift = old !== expected;
  const changes = read('commits?path=.github%2Fworkflows&sha=' + base + '&per_page=5');
  const priorities = rankSignals([
    { area: 'preview', impact: 10, events: healthy ? 0 : 1, minutes: 1 },
    { area: 'inventory', impact: 1, events: drift ? changes.length : 0, minutes: 9 },
  ]);
  const decision = weeklyDecision({ baseline: healthy, pending, recent, duplicate,
    drift: drift && priorities[0] === 'inventory', failure, budget: 1 });
  console.log('Protected signals ' + JSON.stringify({ healthy, drift, recent, pending, failure, priorities }));
  return { target, expected, decision };
}

function inScope(p: Pull, base: string) {
  return p?.user.id === bot && p.head.repo?.full_name === repo && p.head.ref === branch(base) &&
    p.base.sha === base && p.base.ref === 'main' && p.state === 'open' && positive(p.number) && fullSha(p.head.sha);
}

export function lookup(base: string) {
  const active = queue();
  if (active.length !== 1 || !inScope(active[0], base) || !baseline(base)) return;
  const pr = active[0];
  const latest = read('actions/workflows/check.yml/runs?event=pull_request&head_sha=' + pr.head.sha + '&per_page=2');
  const run = latest.workflow_runs[0];
  if (latest.total_count !== 1 || !positive(run?.id) || run.conclusion !== 'success' || run.run_attempt !== 1 ||
    run.pull_requests?.length !== 1 || run.pull_requests[0].number !== pr.number ||
    run.pull_requests[0].base.sha !== base) return;
  const reviews = runPages<Origin>('actions/workflows/diagnose.yml/runs?event=workflow_run&head_sha=' + base, 0, Date.now());
  const matches = reviews.filter(r =>
    r.display_title === 'Review preview ' + run.id + ' attempt 1');
  if (matches.length !== 1 || !positive(matches[0].id) || matches[0].conclusion !== 'success') return;
  const previewJobs = attempts(run.id);
  const reviewJobs = attempts(matches[0].id);
  if (run.event !== 'pull_request' || run.path !== '.github/workflows/check.yml' ||
    run.head_sha !== pr.head.sha || matches[0].head_sha !== base || matches[0].run_attempt !== 1 ||
    matches[0].event !== 'workflow_run' || matches[0].path !== '.github/workflows/diagnose.yml' ||
    !passedPreview(previewJobs) ||
    !executed(reviewJobs, 'diagnose', ['Report failure category or verify protected associations',
      'Inspect new engineering tools and paired tests from trusted main'])) return;
  return { pr, preview: run.id as number, review: matches[0].id as number };
}

type Origin = {
  id: number; path: string; display_title: string; event: string; actor: { id: number };
  run_attempt: number; conclusion: string; status: string; head_branch: string; head_sha: string;
  created_at: string; updated_at: string;
};
type Job = { name: string; conclusion: string; steps: { name: string; conclusion: string }[] };
export function executed(jobs: Job[], name: string, steps: string[]) {
  return jobs.length === 1 && jobs[0].name === name && jobs[0].conclusion === 'success' &&
    steps.every(label => jobs[0].steps.filter(s => s.name === label).length === 1 &&
      jobs[0].steps.some(s => s.name === label && s.conclusion === 'success'));
}

export function verifyOrigin(base: string, proposed: string, id: number, run: Origin,
  jobs: Job[], flows: { state: string; updated_at: string }[]) {
  const started = Date.parse(run.created_at);
  const work = jobs.filter(j => j.name === 'maintenance');
  requireState(positive(id) && run.id === id && run.actor.id === operator && run.head_sha === base &&
    run.head_branch === 'main' && run.path === '.github/workflows/' + writer &&
    ['schedule', 'workflow_dispatch'].includes(run.event) && run.run_attempt === 1 &&
    run.status === 'completed' && run.conclusion === 'success' && run.display_title === 'Material writer - maintain' &&
    started <= Date.parse(proposed) && Date.parse(proposed) <= Date.parse(run.updated_at) &&
    flows.length === 2 && flows.every(f => f.state === 'active' && Date.parse(f.updated_at) < started) &&
    work.length === 1 && work[0].conclusion === 'success' &&
    work[0].steps.some(s => s.name === 'Open one draft and await separate checks' && s.conclusion === 'success'),
    'Unverified or revoked maintenance origin');
}

export function currentRequest(base: string) {
  const ready = lookup(base);
  if (!ready || ready.pr.draft) return;
  // Bind the actual signed commit to the completed proposing job. A bot PR,
  // a matching report, or a human readiness change alone is insufficient.
  const commit = read('commits/' + ready.pr.head.sha);
  requireState(commit.sha === ready.pr.head.sha && commit.author?.id === bot &&
    commit.commit.verification?.verified === true && commit.parents.length === 1 &&
    commit.parents[0].sha === base, 'Unverified maintenance commit');
  const id = Number(/^chore: refresh pinned Actions inventory \(run ([1-9]\d{0,15})\)$/.exec(commit.commit.message.trim())?.[1]);
  requireState(positive(id), 'Missing writer run');
  const run = read('actions/runs/' + id);
  verifyOrigin(base, ready.pr.created_at, id, run, attempts(id),
    [read('actions/workflows/' + writer), read('actions/workflows/' + merger)]);
  return { repository: repo, target: 'main', base, head: ready.pr.head.sha, pr: ready.pr.number,
    preview: ready.preview, review: ready.review, expiresAt: Date.now() + 10 * 60_000 };
}

function writeOutput(name: string, value: string) {
  requireState(!/[\r\n]/.test(value), 'Unexpected output');
  appendFileSync(process.env.GITHUB_OUTPUT!, name + '=' + value + '\n');
}

function recheck(base: string) {
  verifyLive(writer);
  requireState(read('branches/main').commit.sha === base &&
    read('actions/workflows/' + merger).state === 'active', 'Plan withdrawn');
}

async function maintain(mode: string) {
  const base = process.env.GITHUB_SHA;
  requireState(fullSha(base) && process.env.OPERATION === 'maintain', 'Out of scope');
  verifyOperator(writer);
  const target = branch(base);
  requireTaskRules(target);
  if (mode === 'plan' || mode === 'write') {
    const task = planned(base);
    console.log('Inventory decision: ' + task.decision);
    if (task.decision !== 'refresh') return;
    if (mode === 'plan') {
      writeOutput('refresh', 'true');
      return;
    }
    onlyMaterial();
    recheck(base);
    createTaskRef(target, base);
    recheck(base);
    const head = commitRepair(target.slice('dev/agent-'.length), base, [
      { path: reportPath, contents: Buffer.from(task.expected).toString('base64') },
    ]);
    reviewInventory(base, head);
    writeOutput('head', head);
    return;
  }
  const head = process.env.CANDIDATE;
  requireState(mode === 'propose' && fullSha(head) && !queue().length && !recentCount() &&
    read('git/ref/heads/' + target).object.sha === head, 'Proposal changed');
  onlyMaterial();
  reviewInventory(base, head);
  const commit = read('commits/' + head);
  requireState(commit.author?.id === bot && commit.parents.length === 1 && commit.parents[0].sha === base,
    'Unexpected owner or history');
  recheck(base);
  requireState(!queue().length && !recentCount() && read('git/ref/heads/' + target).object.sha === head,
    'Concurrent proposal');
  const proposal: Pull = openInventory(target);
  requireState(inScope(proposal, base) && proposal.draft && proposal.head.sha === head, 'Check draft');
  console.log('Created inventory draft #' + proposal.number);
  const until = Date.now() + 4 * 60_000;
  while (Date.now() < until) {
    await new Promise(resolve => setTimeout(resolve, 15_000));
    const verified = lookup(base);
    if (!verified) continue;
    const { pr } = verified;
    requireState(pr.number === proposal.number && pr.head.sha === head && pr.draft &&
      pr.node_id === proposal.node_id, 'Draft changed');
    recheck(base);
    const current = read('pulls/' + pr.number);
    requireState(inScope(current, base) && current.draft && current.head.sha === head &&
      current.node_id === pr.node_id, 'Draft moved');
    readyInventory(pr.node_id);
    console.log('Verified preview and protected review. Independent merge still required.');
    return;
  }
  throw new Error('Leave draft for investigation');
}

if (import.meta.main) {
  maintain(process.argv[2]).catch(() => {
    console.error('Maintenance stopped. Check evidence, branch ownership, budget and any pending draft.');
    process.exitCode = 1;
  });
}
