import { appendFileSync } from 'node:fs';
import { createTaskRef, fullSha, onlyMaterial, operator, positive, read, repo, requireState,
  requireDeniedProbeRules, requireTaskRules,
  verifyDeniedProbe, verifyLive, verifyOperator } from './authority.ts';

export type Release = {
  task: string; pr: number; head: string; base: string; scope: 'schema' | 'migration' | 'both';
  attempts: number; expiresAt: number;
};

export function parseRelease(text: string, base: string, now = Date.now()): Release {
  const input = JSON.parse(text);
  requireState(Object.keys(input).sort().join() === 'attempts,base,expiresAt,head,pr,scope,task' &&
    typeof input.task === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(input.task) &&
    !/^(claim|probe)-/.test(input.task) && positive(input.pr) && fullSha(input.base) &&
    input.base === base && fullSha(input.head) && input.head !== base &&
    ['schema', 'migration', 'both'].includes(input.scope) && [1, 2].includes(input.attempts) &&
    positive(input.expiresAt) && input.expiresAt > now && input.expiresAt <= now + 10 * 60_000, 'Invalid release');
  return input;
}

type Pull = {
  number: number; state: string; user: { id: number };
  base: { repo: { full_name: string }; ref: string; sha: string };
  head: { repo: { full_name: string }; ref: string; sha: string };
};

export function matchRelease(release: Release, pull: Pull, now = Date.now()) {
  requireState(release.expiresAt > now && release.pr === pull.number && pull.user?.id === operator &&
    pull.state === 'open' && pull.base.repo?.full_name === repo && pull.head.repo?.full_name === repo &&
    pull.base.ref === 'main' && pull.base.sha === release.base && pull.head.sha === release.head &&
    pull.head.ref === 'dev/agent-' + release.task, 'Task identity, scope or revision changed');
  return 'dev/agent-claim-' + release.pr + '-' + release.head;
}

function execute(mode: string) {
  requireState(mode === 'preflight' || mode === 'reserve', 'Unknown mode');
  const { OPERATION, RELEASE, GITHUB_SHA, GITHUB_RUN_ID } = process.env;
  verifyOperator('material-writer.yml');
  const probe = OPERATION === 'probe' && !RELEASE;
  requireState(fullSha(GITHUB_SHA) && (probe || ((OPERATION === 'handoff' || OPERATION === 'repair') && RELEASE)), 'Invalid request');
  const release = probe ? null : parseRelease(RELEASE!, GITHUB_SHA);
  const name = release ? matchRelease(release, read('pulls/' + release.pr)) : 'dev/agent-probe-' + GITHUB_RUN_ID;
  requireTaskRules(name);
  if (release) {
    requireTaskRules('dev/agent-' + release.task);
    const comparison = read('compare/' + release.base + '...' + release.head + '?per_page=1');
    requireState(comparison.status === 'ahead' && comparison.merge_base_commit?.sha === release.base,
      'Task branch is not based on the trusted revision');
  } else requireDeniedProbeRules();
  if (mode === 'preflight') return;
  onlyMaterial();
  if (probe) verifyDeniedProbe();
  // GitHub creates a unique ref once, across jobs and across machines. A
  // duplicate handoff cannot reacquire the same PR head or refresh its budget.
  requireState(read('branches/main').commit.sha === GITHUB_SHA, 'Branch moved during preflight');
  verifyLive('material-writer.yml');
  if (release) matchRelease(release, read('pulls/' + release.pr));
  createTaskRef(name, release?.head ?? GITHUB_SHA);
  const result = probe ? 'Probe collected. Verify both rules locally with node tools/workflow/verify-probe.ts ' + GITHUB_RUN_ID :
    'Reserved one revision. No change to the source branch was made.';
  appendFileSync(process.env.GITHUB_STEP_SUMMARY!, '### Material writer\n\n' + result + '\n');
  console.log(result);
}

if (import.meta.main) {
  try {
    execute(process.argv[2]);
  } catch (error) {
    // Do not relay GitHub response bodies, ticket data or environment values.
    const reasons = ['Unexpected non-task probe result',
      'Reservation refused or already claimed', 'Reservation mismatch', 'Cannot verify repository state',
      'Branch moved during preflight', 'Task identity, scope or revision changed', 'Invalid release'];
    if (error instanceof Error && reasons.includes(error.message)) console.error(error.message);
    console.error('Writer stopped. Verify run eligibility, branch rules, ownership and reservation state.');
    process.exitCode = 1;
  }
}
