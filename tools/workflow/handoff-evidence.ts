// Read-only preflight run by the local owner. A matching observation is
// necessary for a release, but does not establish consent or confer access.
import { execFileSync } from 'node:child_process';
import { z } from 'zod';
import { handoffScope } from './handoff';
import { identifier } from './metrics';
import { parseRelease } from './branch-writer';

const repository = 'retroSoC/material';
const origin = /^(git@github\.com:|https:\/\/github\.com\/|ssh:\/\/git@github\.com\/)retroSoC\/material(?:\.git)?$/i;
const request = z.strictObject({
  task: identifier,
  pr: z.int().positive(),
  scope: z.enum(['schema', 'migration', 'both']),
  attempts: z.union([z.literal(1), z.literal(2)]),
});
const remote = z.strictObject({
  number: z.int().positive(), state: z.literal('open'), owner: z.int().positive(),
  headRepo: z.literal(repository), baseRepo: z.literal(repository), target: z.literal('main'),
  base: handoffScope.shape.base, head: handoffScope.shape.head, branch: handoffScope.shape.branch,
});
type Local = {
  fetch: string; push: string; branch: string; head: string; upstream: string;
  published: string; base: string; clean: boolean; current: boolean;
};
type Reader = {
  local: () => Local;
  owner: () => number;
  pull: (number: number) => unknown;
};

export function requireLocalContext(env: NodeJS.ProcessEnv) {
  const overrides = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR',
    'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE'];
  if (env.CI || env.GITHUB_ACTIONS || overrides.some(key => env[key] !== undefined)) {
    throw new Error('Use a local checkout without Git workspace overrides.');
  }
}

function assertLocal(state: Local) {
  if (!origin.test(state.fetch) || !origin.test(state.push)) throw new Error('Unexpected repository.');
  if (!state.clean || !state.current || state.upstream !== 'origin/' + state.branch ||
      state.published !== state.head || state.head === state.base) throw new Error('Local work is not ready.');
  handoffScope.shape.branch.parse(state.branch);
}

export function observeHandoff(input: unknown, reader: Reader) {
  const target = request.parse(input);
  const before = reader.local();
  assertLocal(before);
  const actor = reader.owner();
  const pr = remote.parse(reader.pull(target.pr));
  const after = reader.local();
  assertLocal(after);
  if (pr.number !== target.pr || actor !== pr.owner || [before, after].some(state =>
    state.branch !== pr.branch || state.head !== pr.head || state.base !== pr.base)) {
    throw new Error('Ownership or commit mismatch.');
  }
  return {
    ...handoffScope.parse({ repository, task: target.task, branch: pr.branch, head: pr.head, base: pr.base }),
    pr: pr.number, owner: actor, scope: target.scope, requestedAttempts: target.attempts,
    observedAt: new Date().toISOString(), ownerReleased: false, canWrite: false,
  } as const;
}

function read(program: 'git' | 'gh', ...args: string[]) {
  return execFileSync(program, args, {
    encoding: 'utf8', timeout: 20_000, stdio: 'pipe',
    env: { ...process.env, GH_PROMPT_DISABLED: '1', GIT_OPTIONAL_LOCKS: '0' },
  }).trim();
}

// A clean porcelain result is insufficient when Git is allowed to hide
// tracked edits. Do not change the owner's index flags during inspection.
export function ownerWorktreeClean(cwd: string) {
  const git = (...args: string[]) => read('git', '-C', cwd, ...args);
  if (git('rev-parse', '--is-inside-work-tree') !== 'true' || git('rev-parse', '--show-prefix')) return false;
  if (git('status', '--porcelain=v1', '--untracked-files=normal', '--ignore-submodules=none')) return false;
  const entries = git('ls-files', '-v', '-z').split('\0').filter(Boolean);
  // H is a regular cached entry. Lowercase means assume-unchanged and S
  // means skip-worktree (including sparse checkouts).
  return entries.length > 0 && entries.every(entry => entry.startsWith('H '));
}

const reader: Reader = {
  local() {
    const git = (...args: string[]) => read('git', ...args);
    const head = git('rev-parse', '--verify', 'HEAD');
    const base = git('rev-parse', '--verify', 'refs/remotes/origin/main');
    return {
      fetch: git('remote', 'get-url', '--all', 'origin'),
      push: git('remote', 'get-url', '--push', '--all', 'origin'),
      branch: git('symbolic-ref', '--short', 'HEAD'), head, base,
      upstream: git('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}'),
      published: git('rev-parse', '--verify', '@{upstream}'),
      current: git('merge-base', head, base) === base,
      clean: ownerWorktreeClean(process.cwd()),
    };
  },
  owner: () => Number(read('gh', 'api', '--hostname', 'github.com', 'user', '--jq', '.id')),
  pull: number => JSON.parse(read('gh', 'api', '--hostname', 'github.com',
    'repos/' + repository + '/pulls/' + number, '--jq',
    '{number,state,owner:.user.id,headRepo:.head.repo.full_name,baseRepo:.base.repo.full_name,' +
    'target:.base.ref,base:.base.sha,head:.head.sha,branch:.head.ref}')),
};

export function prepareRelease(observed: ReturnType<typeof observeHandoff>, expected: string, now = Date.now()) {
  if (observed.head !== expected || observed.branch !== 'dev/agent-' + observed.task ||
      !Number.isFinite(Date.parse(observed.observedAt)) ||
      Date.parse(observed.observedAt) > now || now - Date.parse(observed.observedAt) > 60_000) {
    throw new Error('Only a fresh observation of the named task and commit can be released.');
  }
  return parseRelease(JSON.stringify({ task: observed.task, pr: observed.pr, head: observed.head,
    base: observed.base, scope: observed.scope, attempts: observed.requestedAttempts,
    expiresAt: now + 10 * 60_000 }), observed.base, now);
}

if (import.meta.main) {
  const [task, pr, scope, attempts, flag, expected, ...extra] = process.argv.slice(2);
  if (task === '--help') {
    console.log('pnpm exec tsx tools/workflow/handoff-evidence.ts <task> <pr> <schema|migration|both> <1|2> [--release|--repair <full-head>]');
    console.log('Read-only by default. Stop local writing before either ten-minute dispatch. --release only reserves. --repair permits one checked commit for a failed, generated-only PR. Verify remote progress before resuming.');
  } else {
    try {
      if (extra.length || (flag !== undefined && (!['--release', '--repair'].includes(flag) || !expected))) throw new Error();
      requireLocalContext(process.env);
      const evidence = observeHandoff({ task, pr: Number(pr), scope, attempts: Number(attempts) }, reader);
      if (flag) {
        const release = prepareRelease(evidence, expected);
        console.log(read('gh', 'workflow', 'run', 'material-writer.yml', '--repo', 'github.com/' + repository,
          '--ref', 'main', '-f', flag === '--repair' ? 'operation=repair' : 'operation=handoff',
          '-f', 'release=' + JSON.stringify(release)));
      } else console.log(JSON.stringify(evidence));
    } catch {
      console.error('Handoff unavailable. Check local changes, branch tracking, PR ownership, main and requested scope.');
      process.exitCode = 1;
    }
  }
}
