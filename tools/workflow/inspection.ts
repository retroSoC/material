// Only the collector and reporter have a checkout. Neither receives the model
// credential. Keep this file runnable by pinned Node without a package install.
import { historicalPreview, prerequisiteStep } from './preview-jobs.ts';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';

const repo = 'retroSoC/material';
const previewPath = '.github/workflows/check.yml';
const maxRuns = 6;
const weeklies = ['astro', '@playwright/test', 'typescript', 'vitest', 'zod', 'pnpm'] as const;
const categories = ['ci', 'review', 'toolchain', 'skills', 'dependencies'];
const priorities = ['P0', 'P1', 'P2'];
const numericId = (n: number) => Number.isSafeInteger(n) && n > 0;
const revision = (value: string) => /^[0-9a-f]{40}$/.test(value);
const read = (path: string) => readFileSync(path, 'utf8');
const pinned = (value: unknown) => typeof value === 'string' && /^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(value) ? value : null;

type Run = {
  id: number; path: string; event: string; conclusion: string | null; status: string;
  run_started_at: string; updated_at: string; head_branch: string; head_sha: string;
  run_attempt: number; head_repository: { full_name: string };
  pull_requests: { number: number; base: { ref: string; sha: string }; head: { sha: string } }[];
};
type Pull = {
  number: number; created_at: string; state: string; draft: boolean; changed_files: number;
  base: { ref: string; sha: string }; head: { ref: string; sha: string; repo: { full_name: string } };
};
type Change = { filename: string; previous_filename?: string; additions: number; deletions: number };
type Job = { name: string; conclusion: string; steps: { name: string; conclusion: string }[] };

function readGitHub(path: string, select?: string) {
  const data = execFileSync('gh', ['api', 'repos/' + repo + '/' + path, ...(select ? ['--jq', select] : [])], {
    encoding: 'utf8', stdio: 'pipe', maxBuffer: 8 * 1024 * 1024, timeout: 20_000,
    env: { ...process.env, GH_PROMPT_DISABLED: '1' },
  });
  return JSON.parse(data);
}

// Count started inspections conservatively, including failed invocations.
export function withinBudget(page: { total_count: number; workflow_runs: Run[] }, current: number) {
  return numericId(current) && page.total_count === page.workflow_runs.length &&
    page.workflow_runs.filter(r => r.id !== current && r.conclusion !== 'skipped').length < maxRuns;
}

function checkedStage(run: Run, api: typeof readGitHub) {
  if (!numericId(run.id) || !numericId(run.run_attempt)) throw new Error('Invalid run');
  const page = api('actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100');
  if (page.jobs.length !== page.total_count) throw new Error('Incomplete evidence');
  return failureStage(page.jobs, run.conclusion);
}

export function ciStats(runs: Run[], base: string, api: typeof readGitHub) {
  const sample = runs.filter(r => r.path === previewPath && r.status === 'completed' &&
    (r.event === 'push' || r.event === 'pull_request')).slice(0, 20);
  const main = runs.find(r => r.path === previewPath && r.event === 'push' && r.head_branch === 'main' && r.head_sha === base);
  let currentMain = 'unknown';
  if (main?.status === 'completed') {
    if (main.conclusion === 'success') currentMain = checkedStage(main, api);
    if (main.conclusion === 'failure' || main.conclusion === 'timed_out') currentMain = 'failed';
  }
  const durations = sample.map(r => (Date.parse(r.updated_at) - Date.parse(r.run_started_at)) / 1000)
    .filter(n => Number.isFinite(n) && n >= 0).sort((a, b) => a - b);
  const failed = sample.filter(r => r.conclusion === 'failure' || r.conclusion === 'timed_out');
  return {
    currentMain,
    sampled: sample.length, passed: sample.filter(r => r.conclusion === 'success').length,
    failedPRs: failed.filter(r => r.event === 'pull_request').length,
    failedPushes: failed.filter(r => r.event === 'push').length,
    cancellations: sample.filter(r => r.conclusion === 'cancelled').length,
    p50Seconds: durations.length ? Math.round(durations[Math.floor((durations.length - 1) / 2)]) : null,
  };
}

export function trustedTrigger(run: Run, base: string, pull?: Pull) {
  if (!revision(base) || run.path !== previewPath || run.run_attempt !== 1 ||
      run.head_repository?.full_name !== repo || !revision(run.head_sha) || run.status !== 'completed') return false;
  const failed = run.conclusion === 'failure' || run.conclusion === 'timed_out';
  if (run.event === 'push') return failed && run.head_branch === 'main' && run.head_sha === base;
  const [tested] = run.pull_requests;
  return run.event === 'pull_request' && (failed || run.conclusion === 'success') &&
    run.pull_requests.length === 1 && !!pull && numericId(pull.number) &&
    tested.number === pull.number && tested.base?.ref === 'main' &&
    tested.base.sha === base && tested.head?.sha === run.head_sha && pull.state === 'open' &&
    pull.base.ref === 'main' && pull.base.sha === base && pull.head.repo?.full_name === repo &&
    pull.head.sha === run.head_sha && pull.head.ref === run.head_branch && pull.head.ref.startsWith('dev/');
}

export function failureStage(jobs: Job[], conclusion: string | null) {
  const match = jobs.filter(j => j.name === 'preview');
  if (match.length !== 1 || match[0].conclusion !== conclusion) throw new Error('Ambiguous preview job');
  const steps = match[0].steps;
  if (conclusion === 'success') {
    if (!historicalPreview(jobs)) throw new Error('Full checks missing');
    return 'passed';
  }
  if (conclusion === 'timed_out') return 'timeout';
  const failed = steps.find(s => s.conclusion === 'failure')?.name;
  if (failed === 'Run full preview checks' || failed === prerequisiteStep) return 'checks';
  if (failed === 'Install locked dependencies') return 'install';
  if (failed === 'Record preview environment') return 'browser';
  return 'unknown';
}

// Never send filenames, patches, titles, comments, step names or log excerpts.
export function reviewStats(files: Change[]) {
  const counts = { files: files.length, added: 0, deleted: 0, generated: 0, tests: 0,
    workflows: 0, skills: 0, toolchain: 0, site: 0, rules: 0 };
  for (const file of files) {
    for (const count of [file.additions, file.deletions]) {
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid diff');
    }
    counts.added += file.additions;
    counts.deleted += file.deletions;
    const touches = (pattern: RegExp) => [file.filename, file.previous_filename].some(p => p && pattern.test(p));
    if (touches(/^(data\/library\/|docs\/migration-report\.md$|schemas\/archive\.schema\.json$)/)) counts.generated++;
    if (touches(/^tests\//)) counts.tests++;
    if (touches(/^\.github\/workflows\//)) counts.workflows++;
    if (touches(/^(\.agents\/|AGENTS\.md$)/)) counts.skills++;
    if (touches(/^(package\.json|\.node-version|pnpm-.+\.yaml)$/)) counts.toolchain++;
    if (touches(/^site\//)) counts.site++;
    if (touches(/^(tools\/|schemas\/archive\.ts$)/)) counts.rules++;
  }
  return counts;
}

function engineering() {
  const pkg = JSON.parse(read('package.json'));
  const node = pinned(read('.node-version').trim());
  const pnpm = pinned(pkg.packageManager.replace(/^pnpm@/, ''));
  const skills = ['material-verify-changes', 'material-deliver-pr'].map(name =>
    read('.agents/skills/' + name + '/SKILL.md'));
  const commands = skills.flatMap(s => [...s.matchAll(/`pnpm ([a-z][a-z:\d-]*)/g)].map(m => m[1]));
  const workflows = readdirSync('.github/workflows').filter(f => /\.ya?ml$/.test(f))
    .map(f => read('.github/workflows/' + f));
  const actions = workflows.flatMap(s => [...s.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)].map(m => m[1]));
  return {
    toolchain: { node, pnpm, nodeMatches: !!node && node === pkg.engines.node,
      workflows: workflows.length, actionRefs: actions.length,
      unpinnedActions: actions.filter(name => !/@[a-f0-9]{40}$/.test(name)).length },
    skills: { sampled: skills.length, commands: commands.length,
      missingCommands: commands.filter(c => !['exec', 'install'].includes(c) && !Object.hasOwn(pkg.scripts, c)).length },
  };
}

async function dependencies() {
  const pkg = JSON.parse(read('package.json'));
  return Promise.all(weeklies.map(async name => {
    const current = pinned(name === 'pnpm' ? pkg.packageManager.slice(5) :
      pkg.dependencies[name] ?? pkg.devDependencies[name]);
    let latest = null;
    try {
      const response = await fetch('https://registry.npmjs.org/' + encodeURIComponent(name) + '/latest',
        { redirect: 'error', signal: AbortSignal.timeout(6000) });
      if (response.ok) latest = pinned((await response.json()).version);
    } catch { /* Keep unavailable registry evidence explicit. */ }
    return { name, current, latest };
  }));
}

export async function collect(env: NodeJS.ProcessEnv, api = readGitHub) {
  const base = env.GITHUB_SHA!;
  if (env.GITHUB_REPOSITORY !== repo || env.GITHUB_REF !== 'refs/heads/main' ||
      !revision(base) || env.GITHUB_RUN_ATTEMPT !== '1') throw new Error('Untrusted context');
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const usage = api('actions/workflows/inspect.yml/runs?per_page=100&created=%3E%3D' + date);
  if (!withinBudget(usage, Number(env.GITHUB_RUN_ID))) return 'Daily inspection limit reached or incomplete run history.';
  if (api('commits/main', '{sha}').sha !== base) return 'Main advanced. Skipping obsolete snapshot.';
  let scope = now.getUTCDay() === 1 ? 'weekly' : 'daily';
  let trigger;
  if (env.GITHUB_EVENT_NAME === 'workflow_dispatch') {
    if (env.SCOPE !== 'daily' && env.SCOPE !== 'weekly') throw new Error('Invalid scope');
    scope = env.SCOPE;
  } else if (env.GITHUB_EVENT_NAME === 'workflow_run') {
    const id = Number(env.PREVIEW_RUN);
    if (!numericId(id)) throw new Error('Invalid run');
    const path = 'actions/runs/' + id;
    const run: Run = api(path);
    const number = run.event === 'pull_request' ? run.pull_requests[0]?.number : 0;
    const pull: Pull | undefined = numericId(number) ? api('pulls/' + number) : undefined;
    if (run.id !== id || !trustedTrigger(run, base, pull)) return 'Skipped stale or out-of-scope preview.';
    const stage = checkedStage(run, api);
    let changes;
    if (pull) {
      const files = api('pulls/' + number + '/files?per_page=100', '[.[] | {filename,previous_filename,additions,deletions}]');
      if (files.length !== pull.changed_files) return 'Skipped incomplete PR diff.';
      changes = reviewStats(files);
    }
    scope = run.event === 'pull_request' ? 'pr' : 'incident';
    trigger = { run: id, pr: scope === 'pr' ? pull?.number : undefined, stage, changes };
  } else if (env.GITHUB_EVENT_NAME !== 'schedule') throw new Error('Unsupported event');

  const history = api('actions/workflows/check.yml/runs?per_page=30').workflow_runs;
  const pulls: Pull[] = api('pulls?state=open&base=main&per_page=50');
  const snapshot = JSON.stringify({
    scope, trigger, ci: ciStats(history, base, api),
    review: { sampledOpen: pulls.length, drafts: pulls.filter(p => p.draft).length,
      olderThan24h: pulls.filter(p => +now - Date.parse(p.created_at) >= 86_400_000).length },
    ...engineering(), dependencies: scope === 'weekly' ? await dependencies() : undefined,
  });
  if (Buffer.byteLength(snapshot) > 4096) throw new Error('Snapshot exceeds input bound');
  if (api('commits/main', '{sha}').sha !== base) return 'Main changed during collection.';
  if (trigger) {
    const latest: Run = api('actions/runs/' + trigger.run);
    const pull = trigger.pr ? api('pulls/' + trigger.pr) : undefined;
    if (latest.id !== trigger.run || !trustedTrigger(latest, base, pull)) return 'Preview changed during collection.';
  }
  appendFileSync(env.GITHUB_OUTPUT!, 'snapshot=' + snapshot + '\n');
  return 'Collected a bounded ' + scope + ' engineering snapshot.';
}

// Treat model output as untrusted, including when a structured response was
// requested. Nothing from the response is evaluated as shell or workflow code.
function plain(value: unknown) {
  if (typeof value !== 'string') throw new Error('Invalid text');
  const text = value.replaceAll('@playwright/test', 'Playwright');
  if (!/[a-z]/i.test(text) || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) || text.length > 420 ||
      /[\p{Cc}\p{Cf}<>@]|:\/\/|www\.|\b(?:sk-|gh[pousr]_|github_pat_)/iu.test(text)) {
    throw new Error('Invalid text');
  }
  return text.trim().replace(/[\\`*_{}[\]()!#|~]/g, '\\$&');
}

export function recommendations(raw: string) {
  if (Buffer.byteLength(raw) > 8192) throw new Error('Oversized report');
  const report = JSON.parse(raw);
  if (Object.keys(report).sort().join() !== 'findings,summary' ||
      !Array.isArray(report.findings) || report.findings.length > 3) throw new Error('Invalid report');
  const lines = [plain(report.summary)];
  for (const item of report.findings) {
    if (Object.keys(item).sort().join() !== 'area,next,observation,priority' ||
        !categories.includes(item.area) || !priorities.includes(item.priority)) throw new Error('Invalid finding');
    lines.push(`**${item.priority} · ${item.area}** ${plain(item.observation)}`, plain(item.next));
  }
  return lines.join('\n\n');
}

function report() {
  const env = process.env;
  const snapshot = JSON.parse(env.SNAPSHOT!);
  const { scope, ci, review, trigger, skills, toolchain, dependencies } = snapshot;
  const lines = [
    `## Material · ${scope} · ${env.GITHUB_SHA!.slice(0, 12)}`, '',
    `Main preview **${ci.currentMain}**. Of the last ${ci.sampled} checks, ${ci.passed} passed. ` +
      `PR failures: ${ci.failedPRs}. Push failures: ${ci.failedPushes}. Cancellations: ${ci.cancellations}.`,
    `Open PRs sampled: ${review.sampledOpen}. Older than 24 hours: ${review.olderThan24h}.`,
    `Skills checked: ${skills.sampled}. Missing commands: ${skills.missingCommands}. Unpinned Actions: ${toolchain.unpinnedActions}.`,
  ];
  if (trigger) lines.push(`[Triggering check](https://github.com/${repo}/actions/runs/${trigger.run}/attempts/1) · ${trigger.stage}` +
    (trigger.pr ? ` · PR #${trigger.pr} · ${trigger.changes.files} files` : ''));
  if (dependencies) {
    lines.push('', '| Dependency | Current | Latest upstream |', '|---|---|---|');
    for (const item of dependencies) lines.push(`| ${item.name} | ${item.current ?? 'Unknown'} | ${item.latest ?? 'Unknown'} |`);
  }
  lines.push('', '### AI recommendations', '');
  try {
    if (env.INSPECT_RESULT !== 'success') throw new Error('Model unavailable');
    lines.push(recommendations(env.REPORT!));
    console.log('Validated structured AI report. See the job summary.');
  } catch {
    lines.push('No valid AI report was available. Only the collected metrics appear above.');
    process.exitCode = 1;
  }
  lines.push('', 'Advisory only. Inspection is read-only. Required checks and independent reviews still apply.');
  return lines.join('\n');
}

if (import.meta.main) {
  try {
    const mode = process.argv[2];
    if (mode !== 'collect' && mode !== 'report') throw new Error('Use collect or report');
    const summary = mode === 'collect' ? await collect(process.env) : report();
    appendFileSync(process.env.GITHUB_STEP_SUMMARY!, summary + '\n');
  } catch {
    // API errors can include repository data. The logs must not copy those bodies.
    console.error('Inspection failed. Check event provenance, input completeness and read permissions.');
    process.exitCode = 1;
  }
}
