import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { failure, repair, Stop, type Step, type Generator, type Attempt } from './repair';

const scripts: Record<Step, string[]> = {
  install: ['install', '--offline', '--frozen-lockfile'],
  validate: ['validate'],
  schema: ['schema'],
  migration: ['migrate'],
  check: ['check'],
};

export const repairUsage = `pnpm workflow repair <full-HEAD-sha> <schema|migration|both> [--retry-transient]
Run once per revision in a trusted, clean local dev/ checkout with cached dependencies.
Regenerate only the selected tracked outputs in a disposable clone. After pnpm check
passes, apply the verified diff locally for review. No staging, commits or remote calls.
Review .cache/workflow/repair/<sha>.jsonl for the attempt history. Timeout: 10 minutes.`;

const schema = 'schemas/archive.schema.json';
const migration = new Set([
  'docs/migration-report.md', 'data/library/manifest.json', 'data/library/review.json',
  'data/library/mapping.tsv', ...['account', 'context', 'detail', 'entries', 'measurements',
    'metric', 'milestone', 'sources', 'tapeout'].map(name => 'data/library/' + name + '.jsonl'),
]);

export function allowedOutput(path: string, generator: Generator) {
  return generator === 'schema' ? path === schema : migration.has(path);
}

// pnpm launches nested processes. Bound output in memory and stop only this
// invocation's process tree before discarding the checkout.
export function runStep(runner: string, cwd: string, step: Step, timeout: number): Promise<Attempt['outcome']> {
  return new Promise(resolve => {
    const js = /\.[cm]?js$/i.test(runner);
    const windows = process.platform === 'win32';
    const child = spawn(js ? process.execPath : runner, [...(js ? [runner] : []), ...scripts[step]], {
      cwd, detached: !windows, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', GH_TOKEN: '', GITHUB_TOKEN: '' },
    });
    let stopped: 'timeout' | 'failed' | undefined;
    const output: Buffer[] = [];
    let size = 0;
    function stop(reason: 'timeout' | 'failed') {
      if (stopped) return;
      stopped = reason;
      if (!child.pid) return;
      try {
        if (!windows) process.kill(-child.pid, 'SIGKILL');
        else if (child.exitCode === null && child.signalCode === null) {
          execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'],
            { stdio: 'ignore', windowsHide: true, timeout: 5000 });
        }
      } catch {
        child.kill('SIGKILL');
      }
      child.stdout.destroy();
      child.stderr.destroy();
    }
    const timer = setTimeout(() => stop('timeout'), timeout);
    const collect = (data: Buffer) => {
      size += data.length;
      if (size > 8 * 1024 * 1024) stop('failed');
      else output.push(data);
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    child.on('error', () => stop('failed'));
    child.once('close', code => {
      clearTimeout(timer);
      resolve(stopped ?? (code === 0 ? 'passed' : failure(step, Buffer.concat(output).toString())));
    });
  });
}

function git(cwd: string, ...args: string[]) {
  return execFileSync('git', args, { cwd, stdio: 'pipe', timeout: 30_000, maxBuffer: 16 * 1024 * 1024 });
}

function ref(cwd: string, name: string) {
  return git(cwd, 'rev-parse', '--verify', name).toString().trim();
}

function patch(cwd: string, allowed: Set<Generator>) {
  const status = git(cwd, 'status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all');
  for (const entry of status.toString().split('\0').filter(Boolean)) {
    if (!entry.startsWith(' M ') || ![...allowed].some(kind => allowedOutput(entry.slice(3), kind))) {
      throw new Stop('unexpected change outside generated outputs');
    }
  }
  if (git(cwd, 'diff', '--summary', 'HEAD').length) throw new Stop('unexpected file mode change');
  return git(cwd, 'diff', '--no-ext-diff', '--no-textconv', '--binary', 'HEAD', '--');
}

export async function localRepair(args: string[]) {
  const [head, scope, retry] = args;
  if (!/^[0-9a-f]{40}$/.test(head) || (scope !== 'schema' && scope !== 'migration' && scope !== 'both') ||
      args.length > 3 || (retry !== undefined && retry !== '--retry-transient')) {
    throw new Stop(repairUsage);
  }
  if (process.env.CI || process.env.GITHUB_ACTIONS) throw new Stop('local invocation only');
  if (['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY']
    .some(key => process.env[key])) throw new Stop('unset Git workspace overrides');
  const root = process.cwd();
  const runner = process.env.npm_execpath;
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const version = /^pnpm\/(\S+) /.exec(process.env.npm_config_user_agent ?? '')?.[1];
  if (!runner || !version || pkg.packageManager !== 'pnpm@' + version ||
      process.versions.node !== readFileSync('.node-version', 'utf8').trim()) {
    throw new Stop('use pinned Node and pnpm');
  }
  const branch = () => git(root, 'branch', '--show-current').toString().trim();
  const name = branch();
  if (!/^dev\/[a-z0-9][a-z0-9-]*$/.test(name) || git(root, 'rev-parse', '--show-prefix').toString().trim()) {
    throw new Stop('run at the root of a local dev/ branch');
  }
  const base = ref(root, 'refs/remotes/origin/main');
  const deadline = Date.now() + 600_000;
  function guard() {
    if (branch() !== name || ref(root, 'HEAD') !== head || ref(root, 'refs/remotes/origin/main') !== base ||
        git(root, 'status', '--porcelain=v1', '-z', '--untracked-files=normal').length) {
      throw new Stop('branch, revision, base or working tree changed');
    }
    if (Date.now() >= deadline) throw new Stop('timeout');
  }
  guard();
  const directory = join(root, '.cache', 'workflow', 'repair');
  mkdirSync(directory, { recursive: true });
  const file = join(directory, head + '.jsonl');
  // Exclusive creation also prevents two invocations from spending the same
  // revision's budget. An interrupted attempt stays recorded and fails closed.
  try {
    writeFileSync(file, JSON.stringify({ head, base, scope, retry: !!retry }) + '\n', { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Stop('revision already attempted');
    throw error;
  }
  const record = (data: unknown) => appendFileSync(file, JSON.stringify(data) + '\n');
  let cwd: string | undefined;
  try {
    cwd = mkdtempSync(join(tmpdir(), 'material-repair-'));
    const clone = cwd;
    git(root, 'clone', '--quiet', '--no-hardlinks', '--single-branch', '--branch', name, '--', root, clone);
    if (ref(clone, 'HEAD') !== head) throw new Stop('snapshot moved');
    const allowed = new Set<Generator>();
    let verified = Buffer.alloc(0);
    const actions = await repair({
      scope, retryTransient: !!retry, guard, record,
      async run(step) {
        const outcome = await runStep(runner, clone, step, Math.max(1, deadline - Date.now()));
        if (outcome === 'timeout') return outcome;
        if (ref(clone, 'HEAD') !== head) throw new Stop('snapshot moved');
        const generating = step === 'schema' || step === 'migration';
        if (generating) allowed.add(step);
        const next = patch(clone, allowed);
        if (!generating && !next.equals(verified)) throw new Stop('validation changed the patch');
        if (outcome !== 'passed') return outcome;
        if (generating && next.equals(verified)) throw new Stop('generator made no progress');
        verified = next;
        return 'passed';
      },
    });
    guard();
    // Git applies all hunks or none. Never copy files from an unverified run.
    if (verified.length) execFileSync('git', ['apply', '--whitespace=nowarn', '-'], {
      cwd: root, input: verified, stdio: 'pipe', timeout: 30_000,
    });
    const summary = { head, actions, status: verified.length ? 'repaired' : 'clean' };
    record(summary);
    return JSON.stringify(summary);
  } catch (error) {
    const reason = error instanceof Stop ? error.message : 'local execution failed';
    record({ status: 'stopped', reason });
    throw new Stop(reason);
  } finally {
    if (cwd) rmSync(cwd, { recursive: true, force: true, maxRetries: 3 });
  }
}
