// A single pre-authorized, non-executable target. No untrusted issue text,
// model output or candidate code can supply a branch, path or command.
import { appendFileSync } from 'node:fs';
import { fullSha, positive, read, repo, requireState, verifyOperator, verifyLive,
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
      run.event !== 'push' || run.conclusion !== 'success' || run.status !== 'completed' || !positive(run.id)) return false;
  const jobs = read('actions/runs/' + run.id + '/jobs?filter=latest');
  const job = jobs.jobs[0];
  return jobs.total_count === 1 && job.name === 'preview' && job.conclusion === 'success' &&
    job.steps.some((s: {name: string; conclusion: string}) =>
      s.name === 'Run full preview checks' && s.conclusion === 'success');
}

type Pull = {
  number: number; state: string; draft: boolean; node_id: string; created_at: string;
  user: {id: number}; head: {ref: string; sha: string; repo: {full_name: string}};
  base: {ref: string; sha: string};
};
function queue() {
  const page: Pull[] = read('pulls?base=main&state=open&per_page=100');
  requireState(page.length < 100, 'Ambiguous queue');
  return page.filter(p => p.head.repo?.full_name === repo && p.head.ref.startsWith('dev/agent-'));
}

function recentCount() {
  const page: Pull[] = read('pulls?state=all&sort=created&direction=desc&per_page=100');
  const since = Date.now() - 7 * 86400000;
  requireState(page.length < 100 || Date.parse(page[99].created_at) < since, 'Incomplete history');
  return page.filter(p => p.user.id === bot && Date.parse(p.created_at) >= since).length;
}

function branch(base: string) { return 'dev/agent-inventory-' + base.slice(0, 12); }
function planned(base: string) {
  const target = branch(base);
  const { old, expected } = report(base);
  const pending = queue().length;
  const recent = recentCount();
  const duplicate = read('git/matching-refs/heads/' + target).length > 0;
  const runs = read('actions/workflows/' + writer + '/runs?head_sha=' + base + '&per_page=100');
  requireState(runs.total_count < 100, 'Incomplete maintenance history');
  const failure = runs.workflow_runs.some((r: {display_title: string; conclusion: string}) =>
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
  const reviews = read('actions/workflows/diagnose.yml/runs?event=workflow_run&head_sha=' + base + '&per_page=30');
  const matches = reviews.workflow_runs.filter((r: {display_title:string}) =>
    r.display_title === 'Review preview ' + run.id + ' attempt 1');
  if (matches.length !== 1 || !positive(matches[0].id) || matches[0].conclusion !== 'success') return;
  return { pr, preview: run.id as number, review: matches[0].id as number };
}

export function currentRequest(base: string) {
  const ready = lookup(base);
  if (!ready || ready.pr.draft) return;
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
