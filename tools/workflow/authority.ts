// Only trusted main may run an OIDC job. Never install dependencies, import PR
// modules, interpret issue text or pass credentials to a candidate process.
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';

export const repo = 'retroSoC/material';
export const operator = 13957314;
export const fullSha = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{40}$/.test(v);
export const positive = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;

export function requireState(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason);
}

// Avoid inheriting OIDC credentials in gh. Never print a CLI error, payload
// or token. Return only parsed responses to the caller.
function request(path: string, token: string | undefined, body?: object, method: 'POST' | 'PUT' = 'POST') {
  requireState(token, 'Missing credential');
  const args = ['api', '--hostname', 'github.com', path];
  if (body) args.push('--method', method, '--input', '-');
  const result = spawnSync('gh', args, {
    encoding: 'utf8', timeout: 15_000, maxBuffer: 8 * 1024 * 1024,
    env: { PATH: process.env.PATH, HOME: homedir(), GH_TOKEN: token, GH_PROMPT_DISABLED: '1',
      GH_NO_UPDATE_NOTIFIER: '1' },
    input: body ? JSON.stringify(body) : undefined,
  });
  return { ok: result.status === 0 && !result.error, failed: !result.error && result.status === 1, output: result.stdout };
}

export function read(path: string) {
  const result = request('repos/' + repo + '/' + path, process.env.GH_TOKEN);
  requireState(result.ok, 'Cannot verify repository state');
  return JSON.parse(result.output);
}

export function commitRepair(task: string, head: string, additions: { path: string; contents: string }[]) {
  requireState(/^[a-z][a-z0-9-]{0,47}$/.test(task) && !/^(probe|claim)-/.test(task) && fullSha(head) &&
    additions.length > 0, 'Invalid repair request');
  const response = request('graphql', process.env.APP_TOKEN, {
    query: 'mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }',
    variables: { input: {
      branch: { repositoryNameWithOwner: repo, branchName: 'dev/agent-' + task },
      expectedHeadOid: head, fileChanges: { additions },
      message: { headline: process.env.OPERATION === 'maintain'
        ? 'chore: refresh pinned Actions inventory (run ' + process.env.GITHUB_RUN_ID + ')'
        : 'chore: restore verified generated outputs' },
    } },
  });
  requireState(response.ok, 'Conditional commit refused');
  const result = JSON.parse(response.output);
  const sha = result.data?.createCommitOnBranch?.commit?.oid;
  requireState(!result.errors && fullSha(sha) && sha !== head, 'Unconfirmed commit');
  return sha;
}

export function onlyMaterial() {
  const response = request('installation/repositories?per_page=2', process.env.APP_TOKEN);
  requireState(response.ok, 'Cannot verify token scope');
  const page = JSON.parse(response.output);
  requireState(page.total_count === 1 && page.repositories.length === 1 &&
    page.repositories[0].id === 1509356844 && page.repositories[0].full_name === repo, 'Token exceeds approved repository');
}

// No bypass parameters. GitHub atomically compares the PR head and applies
// the independent, up-to-date preview rule to the current target branch.
export function squash(pr: number, head: string) {
  checkContext(process.env, 'material-merge.yml');
  requireState(positive(pr) && fullSha(head), 'Invalid merge identity');
  const response = request('repos/' + repo + '/pulls/' + pr + '/merge', process.env.APP_TOKEN,
    { sha: head, merge_method: 'squash', commit_title: 'chore: merge reviewed maintenance change (#' + pr + ')',
      commit_message: 'Verified source revision ' + head + '.' }, 'PUT');
  requireState(response.ok, 'GitHub refused merge');
  const result = JSON.parse(response.output);
  requireState(result.merged === true && fullSha(result.sha), 'Unconfirmed merge');
  return result.sha;
}

export function checkContext(env: NodeJS.ProcessEnv, workflow: string) {
  const scheduled = env.GITHUB_EVENT_NAME === 'schedule' && env.OPERATION === 'maintain' &&
    (workflow === 'material-merge.yml' || workflow === 'material-writer.yml');
  requireState(env.GITHUB_ACTIONS === 'true' && env.GITHUB_REPOSITORY === repo &&
    env.GITHUB_REPOSITORY_ID === '1509356844' && env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_REF_PROTECTED === 'true' && (scheduled || env.GITHUB_EVENT_NAME === 'workflow_dispatch') &&
    env.GITHUB_WORKFLOW_REF === repo + '/.github/workflows/' + workflow + '@refs/heads/main' &&
    env.GITHUB_ACTOR_ID === String(operator) && env.GITHUB_ACTOR === env.GITHUB_TRIGGERING_ACTOR &&
    env.GITHUB_RUN_ATTEMPT === '1' && fullSha(env.GITHUB_SHA) &&
    /^[1-9]\d*$/.test(env.GITHUB_RUN_ID ?? ''), 'Invalid dispatch context');
}

type Rule = { type: string; ruleset_id: number; parameters?: {
  strict_required_status_checks_policy?: boolean;
  required_status_checks?: { context: string; integration_id: number }[];
} };

export function verifyMain(rules: Rule[]) {
  const protectedRules = rules.filter(r => r.ruleset_id === 30390106);
  requireState(['deletion', 'non_fast_forward', 'pull_request'].every(type => protectedRules.some(r => r.type === type)) &&
    protectedRules.some(r => r.type === 'required_status_checks' && r.parameters?.strict_required_status_checks_policy &&
      r.parameters.required_status_checks?.some(c => c.context === 'preview' && c.integration_id === 15368)) &&
    rules.some(r => r.type === 'update' && r.ruleset_id === 30408126), 'Main protection changed');
}

export function requireTaskRules(branch: string) {
  const rules: Rule[] = read('rules/branches/' + encodeURIComponent(branch));
  requireState(['creation', 'update'].every(type => rules.some(r => r.type === type && r.ruleset_id === 30408132)) &&
    ['deletion', 'non_fast_forward'].every(type => rules.some(r => r.type === type && r.ruleset_id === 30408137)),
    'Missing task branch controls');
}

export function requireDeniedProbeRules() {
  const name = 'dev/denied-writer-probe-' + process.env.GITHUB_RUN_ID;
  const rules: Rule[] = read('rules/branches/' + encodeURIComponent(name));
  requireState(rules.some(r => r.type === 'creation' && r.ruleset_id === 30408129), 'Missing probe restriction');
  return name;
}

export function activeRun(flow: { state: string; updated_at: string },
  run: { status: string; created_at: string }) {
  requireState(flow.state === 'active' && run.status === 'in_progress' &&
    Date.parse(flow.updated_at) < Date.parse(run.created_at), 'Workflow stopped or replaced');
}

export function verifyLive(workflow: string) {
  const run = read('actions/runs/' + process.env.GITHUB_RUN_ID);
  activeRun(read('actions/workflows/' + workflow), run);
}

export function verifyOperator(workflow: string) {
  const env = process.env;
  checkContext(env, workflow);
  const person = read('collaborators/' + encodeURIComponent(env.GITHUB_ACTOR!) + '/permission');
  requireState(person.user?.id === operator && person.permission === 'admin', 'Operator permission changed');
  const run = read('actions/runs/' + env.GITHUB_RUN_ID);
  const age = Date.now() - Date.parse(run.created_at);
  requireState(run.event === env.GITHUB_EVENT_NAME && run.run_attempt === 1 && run.status === 'in_progress' &&
    run.actor?.id === operator && run.head_branch === 'main' && run.head_sha === env.GITHUB_SHA &&
    run.path === '.github/workflows/' + workflow && age >= 0 && age < 15 * 60_000, 'Stale workflow run');
  activeRun(read('actions/workflows/' + workflow), run);
  verifyMain(read('rules/branches/main'));
  requireState(read('branches/main').commit.sha === env.GITHUB_SHA, 'Base changed');
}

export function openInventory(branch: string) {
  const base = process.env.GITHUB_SHA;
  checkContext(process.env, 'material-writer.yml');
  requireState(fullSha(base) && branch === 'dev/agent-inventory-' + base.slice(0, 12) &&
    process.env.OPERATION === 'maintain', 'Invalid proposal');
  const res = request('repos/' + repo + '/pulls', process.env.APP_TOKEN, {
    head: branch, base: 'main', draft: true, title: 'chore: refresh the pinned Actions inventory',
    body: 'Regenerate only the operational inventory from protected main. The protected reviewer must reproduce all bytes and reject extra changes. The merge service rechecks the task budget, current head and CI. Revert this report to restore the prior inventory.',
  });
  requireState(res.ok, 'Draft refused');
  return JSON.parse(res.output);
}

export function readyInventory(node: string) {
  checkContext(process.env, 'material-writer.yml');
  requireState(/^PR_[a-zA-Z0-9_-]+$/.test(node) && process.env.OPERATION === 'maintain', 'Unknown PR');
  const response = request('graphql', process.env.APP_TOKEN, {
    query: 'mutation($id:ID!){ markPullRequestReadyForReview(input:{pullRequestId:$id}){ pullRequest{id isDraft} } }',
    variables: { id: node },
  });
  requireState(response.ok, 'Readiness refused');
  const data = JSON.parse(response.output).data?.markPullRequestReadyForReview?.pullRequest;
  requireState(data?.id === node && data.isDraft === false, 'Unconfirmed readiness');
}

export function createTaskRef(branch: string, sha: string) {
  requireState(/^dev\/agent-[a-z0-9-]{1,96}$/.test(branch) && fullSha(sha), 'Out-of-scope branch');
  const ref = 'refs/heads/' + branch;
  const result = request('repos/' + repo + '/git/refs', process.env.APP_TOKEN, { ref, sha });
  requireState(result.ok, 'Reservation refused or already claimed');
  const created = JSON.parse(result.output);
  requireState(created.ref === ref && created.object?.sha === sha, 'Reservation mismatch');
}

// The sole negative probe uses a fresh, disposable name and the unchanged
// main commit. A failure to authenticate is not evidence of rule enforcement.
export function verifyDeniedProbe() {
  const env = process.env;
  checkContext(env, 'material-writer.yml');
  const ref = 'refs/heads/' + requireDeniedProbeRules();
  const response = request('repos/' + repo + '/git/refs', env.APP_TOKEN, { ref, sha: env.GITHUB_SHA });
  requireState(response.failed && read('git/matching-refs/heads/' + requireDeniedProbeRules()).length === 0,
    'Unexpected non-task probe result');
}
