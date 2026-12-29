import { parallelJobs } from './preview-fixture';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ciStats, collect, failureStage, recommendations, reviewStats, trustedTrigger, withinBudget } from '../tools/workflow/inspection';

const repo = { full_name: 'retroSoC/material' };
const base = 'a'.repeat(40), head = 'b'.repeat(40);
const branch = 'dev/example';
const pull = {
  number: 8, state: 'open', draft: true, changed_files: 2, created_at: '2026-01-01T00:00:00Z',
  base: { ref: 'main', sha: base }, head: { ref: branch, sha: head, repo },
};
const run = {
  id: 12, event: 'pull_request', status: 'completed', conclusion: 'success',
  path: '.github/workflows/check.yml', run_attempt: 1, head_sha: head, head_branch: branch,
  head_repository: repo, pull_requests: [{ number: 8, base: pull.base, head: { sha: head } }],
  run_started_at: '2026-01-05T11:15:00Z', updated_at: '2026-01-05T11:15:48Z',
};

describe('inspection admission', () => {
  it('matches the preview attempt, both tested revisions and a live same-repository PR', () => {
    expect(trustedTrigger(run, base, pull)).toBe(true);
    for (const change of [
      { head_repository: { full_name: 'fork/material' } }, { run_attempt: 2 },
      { status: 'in_progress' }, { conclusion: 'cancelled' }, { pull_requests: [] },
      { path: '.github/workflows/other.yml' }, { event: 'workflow_dispatch' },
      { pull_requests: [{ ...run.pull_requests[0], base: { ref: 'main', sha: head } }] },
      { pull_requests: [{ ...run.pull_requests[0], head: { sha: base } }] },
    ]) expect(trustedTrigger({ ...run, ...change }, base, pull)).toBe(false);
    expect(trustedTrigger(run, base, { ...pull, state: 'closed' })).toBe(false);
    expect(trustedTrigger(run, base, { ...pull, head: { ...pull.head, sha: base } })).toBe(false);
    expect(trustedTrigger(run, base, { ...pull, head: { ...pull.head, repo: { full_name: 'fork/material' } } })).toBe(false);
    expect(trustedTrigger(run, head, pull)).toBe(false);
  });

  it('only inspects failed pushes for the current main revision', () => {
    const push = { ...run, event: 'push', head_branch: 'main', head_sha: base, pull_requests: [] };
    expect(trustedTrigger(push, base)).toBe(false);
    expect(trustedTrigger({ ...push, conclusion: 'failure' }, base)).toBe(true);
    expect(trustedTrigger({ ...push, conclusion: 'timed_out' }, head)).toBe(false);
  });

  it('counts failed requests towards the daily allowance and stops on partial history', () => {
    const previous = Array.from({ length: 5 }, (_, id) => ({ ...run, id: id + 1 }));
    const rows = [run, ...previous, { ...run, id: 14, conclusion: 'skipped' }];
    expect(withinBudget({ total_count: 7, workflow_runs: rows }, 12)).toBe(true);
    expect(withinBudget({ total_count: 8, workflow_runs: rows }, 12)).toBe(false);
    expect(withinBudget({ total_count: 8, workflow_runs: [...rows, { ...run, id: 16, conclusion: 'failure' }] }, 12)).toBe(false);
  });
});

describe('public engineering evidence', () => {
  it('passes only the bounded projection to the paid job, and no output for changed runs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'inspection-'));
    const env = {
      GITHUB_REPOSITORY: repo.full_name, GITHUB_REF: 'refs/heads/main', GITHUB_SHA: base,
      GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: '321', GITHUB_EVENT_NAME: 'workflow_run',
      PREVIEW_RUN: String(run.id), GITHUB_OUTPUT: join(dir, 'output'),
    };
    const sensitive = 'private-example';
    const files = [1, 2].map(i => ({ filename: 'tools/' + sensitive + i, patch: sensitive, additions: 2, deletions: 1 }));
    const job = { name: 'preview', conclusion: 'success', steps: [{ name: 'Run full preview checks', conclusion: 'success' }] };
    let current = { ...pull, title: sensitive, body: sensitive };
    const api = (path: string) => {
      if (path.startsWith('actions/workflows/inspect.yml/')) return { total_count: 0, workflow_runs: [] };
      if (path === 'commits/main') return { sha: base };
      if (path === 'actions/runs/12') return { ...run, display_title: sensitive };
      if (path.startsWith('actions/runs/12/attempts/1/jobs')) return { jobs: [job], total_count: 1 };
      if (path === 'pulls/8') return current;
      if (path.startsWith('pulls/8/files')) return files;
      if (path.startsWith('actions/workflows/check.yml/')) return { workflow_runs: [run] };
      if (path.startsWith('pulls?')) return [current];
      throw new Error('Unexpected API call');
    };
    try {
      await collect(env, api);
      const text = readFileSync(env.GITHUB_OUTPUT, 'utf8');
      expect(text).not.toContain(sensitive);
      expect(text).not.toContain('dev/example');
      expect(text.trim().split('\n')).toHaveLength(1);
      expect(JSON.parse(text.slice('snapshot='.length))).toMatchObject({
        scope: 'pr', trigger: { pr: 8, run: 12, changes: { files: 2, rules: 2 } },
        skills: { missingCommands: 0 }, toolchain: { unpinnedActions: 0 },
      });
      current = { ...current, state: 'closed' };
      expect(await collect(env, api)).toContain('Skipped');
      await expect(collect({ ...env, GITHUB_REF: 'refs/heads/dev/test' }, api)).rejects.toThrow();
      await expect(collect({ ...env, GITHUB_RUN_ATTEMPT: '2' }, api)).rejects.toThrow();
      expect(readFileSync(env.GITHUB_OUTPUT, 'utf8')).toBe(text);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps a failed main push separate from any associated pull request', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'inspection-'));
    const env = {
      GITHUB_REPOSITORY: repo.full_name, GITHUB_REF: 'refs/heads/main', GITHUB_SHA: base,
      GITHUB_EVENT_NAME: 'workflow_run', PREVIEW_RUN: '12', GITHUB_RUN_ID: '20',
      GITHUB_RUN_ATTEMPT: '1', GITHUB_OUTPUT: join(dir, 'output'),
    };
    const incident = { ...run, head_branch: 'main', head_sha: base, event: 'push', conclusion: 'failure' };
    try {
      await collect(env, path => {
        if (path.startsWith('actions/workflows/inspect.yml/')) return { total_count: 0, workflow_runs: [] };
        if (path === 'commits/main') return { sha: base };
        if (path === 'actions/runs/12') return incident;
        if (path.startsWith('actions/runs/12/attempts/1/jobs')) return {
          total_count: 1, jobs: [{ name: 'preview', conclusion: 'failure',
            steps: [{ name: 'Install locked dependencies', conclusion: 'failure' }] }],
        };
        if (path.startsWith('actions/workflows/check.yml/')) return { workflow_runs: [incident] };
        if (path.startsWith('pulls?')) return [];
        throw new Error('Main incident must not fetch PR metadata or diffs.');
      });
      const snapshot = JSON.parse(readFileSync(env.GITHUB_OUTPUT, 'utf8').slice('snapshot='.length));
      expect(snapshot.scope).toBe('incident');
      expect(snapshot.trigger).toEqual({ run: 12, stage: 'install' });
      expect(snapshot.ci.currentMain).toBe('failed');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('distinguishes old PR failures from current main and never forwards raw text', () => {
    const bad = { ...run, conclusion: 'failure', display_title: 'forbidden payload' };
    const main = { ...run, event: 'push', head_branch: 'main', head_sha: base };
    const checked = () => ({ total_count: 1, jobs: [{ name: 'preview', conclusion: 'success',
      steps: [{ name: 'Run full preview checks', conclusion: 'success' }] }] });
    const stats = ciStats([bad, main, { ...run, conclusion: 'cancelled' }], base, checked);
    expect(stats).toMatchObject({ currentMain: 'passed', sampled: 3, failedPRs: 1, cancellations: 1, p50Seconds: 48 });
    expect(ciStats([bad], base, checked).currentMain).toBe('unknown');
    expect(() => ciStats([main], base, () => ({ total_count: 0, jobs: [] }))).toThrow();
    expect(ciStats([{ ...main, status: 'in_progress' }, main], base, checked).currentMain).toBe('unknown');
    const change = { filename: 'data/library/forbidden payload.jsonl', previous_filename: 'tests/old.ts',
      additions: 56, deletions: 1, patch: 'forbidden payload' };
    const review = reviewStats([change]);
    expect(review).toMatchObject({ generated: 1, tests: 1, added: 56 });
    expect(JSON.stringify([review, stats])).not.toContain('forbidden payload');
    expect(() => reviewStats([{ ...change, additions: -1 }])).toThrow();
  });

  it('does not describe skipped or missing checks as a successful preview', () => {
    const job = { name: 'preview', conclusion: 'success', steps: [{ name: 'Run full preview checks', conclusion: 'success' }] };
    expect(failureStage([job], 'success')).toBe('passed');
    expect(failureStage(parallelJobs(), 'success')).toBe('passed');
    expect(() => failureStage(parallelJobs().slice(1), 'success')).toThrow('Full checks missing');
    expect(failureStage([{ ...job, conclusion: 'failure', steps: [
      { name: 'Require all checks from this revision and attempt', conclusion: 'failure' },
    ] }], 'failure')).toBe('checks');
    expect(() => failureStage([job, job], 'success')).toThrow();
    expect(() => failureStage([{ ...job, steps: [] }], 'success')).toThrow();
    expect(() => failureStage([{ ...job, steps: [{ ...job.steps[0], conclusion: 'skipped' }] }], 'success')).toThrow();
    expect(failureStage([{ ...job, conclusion: 'failure', steps: [{ name: 'sensitive', conclusion: 'failure' }] }], 'failure')).toBe('unknown');
  });

  it('accepts bounded advice and rejects markup, mentions, links, secrets and unexpected fields', () => {
    const finding = { priority: 'P1', area: 'ci', observation: 'Two PR checks failed', next: 'Check the @playwright/test version' };
    const render = (summary: string, findings: unknown[] = [finding]) => recommendations(JSON.stringify({ summary, findings }));
    expect(render('Healthy')).toContain('Check the Playwright version');
    expect(render('Healthy', [])).toBe('Healthy');
    expect(() => render('状态正常')).toThrow();
    for (const value of ['a\n## title', 'https://example.org', '<img>', '@someone', 'sk-example', 'x'.repeat(421)]) {
      expect(() => render(value)).toThrow();
    }
    expect(() => render('OK', Array(4).fill(finding))).toThrow();
    expect(() => render('OK', [{ ...finding, command: 'do not run' }])).toThrow();
    expect(() => render('OK', [{ ...finding, area: 'unknown' }])).toThrow();
    expect(() => recommendations('not JSON')).toThrow();
  });
});

describe('cloud inspection workflow', () => {
  const source = readFileSync('.github/workflows/inspect.yml', 'utf8');
  const workflow = parse(source);
  const { collect, inspect, report } = workflow.jobs;
  it('runs only on main and keeps all GitHub access read-only', () => {
    expect(source).toContain('Write a short English summary');
    expect(workflow.permissions).toEqual({});
    expect(workflow.on.workflow_run.workflows).toEqual(['Check bilingual preview']);
    expect(Object.keys(workflow.on).sort()).toEqual(['schedule', 'workflow_dispatch', 'workflow_run']);
    expect(collect.if).toContain("github.ref == 'refs/heads/main'");
    expect(collect.if).toContain('github.event.workflow_run.head_repository.full_name == github.repository');
    expect(collect.permissions).toEqual({ contents: 'read', actions: 'read', 'pull-requests': 'read' });
    expect(inspect.permissions).toEqual({});
    expect(report.permissions).toEqual({ contents: 'read' });
    for (const job of [collect, inspect, report]) {
      for (const step of job.steps) {
        if (step.uses) expect(step.uses).toMatch(/@[a-f0-9]{40}$/);
        if (step.uses?.startsWith('actions/checkout@')) {
          expect(step.with.ref).toBe('${{ github.sha }}');
          expect(step.with['persist-credentials']).toBe(false);
        }
        if (step.run) expect(step.run).not.toContain('${{');
      }
    }
  });

  it('isolates the API key to a single job without a checkout, GitHub permissions or paid reruns', () => {
    expect(inspect.environment).toEqual({ name: 'codex-dev', deployment: false });
    expect(collect.environment).toBeUndefined();
    expect(report.environment).toBeUndefined();
    expect(source.match(/secrets\./g)).toHaveLength(1);
    expect(inspect.if).toContain('github.run_attempt == 1');
    expect(inspect.if).toContain('MATERIAL_AI_DISABLED');
    expect(inspect['timeout-minutes']).toBeLessThanOrEqual(10);
    expect(inspect.steps).toHaveLength(1);
    const step = inspect.steps[0];
    expect(step.uses).toBeUndefined();
    expect(step.env.OPENAI_API_KEY).toBe('${{ secrets.OPENAI_API_KEY }}');
    expect(step.env.SNAPSHOT).toBe('${{ needs.collect.outputs.snapshot }}');
    expect(JSON.parse(step.env.SCHEMA).additionalProperties).toBe(false);
  });

  // Exercise the exact request code with a synthetic key and transport.
  // The test process gets no caller credentials and never contacts the API.
  function simulate(status: number, key = 'test-only', snapshot = '{"scope":"weekly"}') {
    const directory = mkdtempSync(join(tmpdir(), 'inspection-api-'));
    const output = join(directory, 'output');
    const step = inspect.steps[0];
    const script = step.run.trim().split('\n').slice(1, -1).join('\n');
    const fixture = `
      let calls = 0;
      globalThis.fetch = async (url, options) => {
        const body = JSON.parse(options.body);
        if (++calls > 1 || url !== 'https://api.openai.com/v1/responses' || options.redirect !== 'error' ||
            options.headers.Authorization !== 'Bearer test-only' || body.store !== false ||
            body.tools.length !== 0 || body.input !== process.env.SNAPSHOT ||
            body.max_output_tokens !== 1400 || !body.text.format.strict) process.exit(71);
        console.log('fixture call');
        const text = JSON.stringify({ summary: 'sample', findings: [] }, null, 2);
        return { ok: ${status} === 200, status: ${status}, json: async () => ({
          status: 'completed', output: [{ type: 'reasoning' }, {
            type: 'message', role: 'assistant', content: [{ type: 'output_text', text }]
          }],
        }) };
      };
    `;
    try {
      const result = spawnSync(process.execPath, ['--input-type=module'], {
        cwd: directory, input: fixture + script, encoding: 'utf8', timeout: 5000,
        env: { SystemRoot: process.env.SystemRoot, GITHUB_OUTPUT: output, OPENAI_API_KEY: key,
          SNAPSHOT: snapshot, SCHEMA: step.env.SCHEMA, INSTRUCTIONS: step.env.INSTRUCTIONS },
      });
      expect(result.stdout + result.stderr).not.toContain('test-only');
      return { code: result.status, calls: result.stdout.match(/fixture call/g)?.length ?? 0,
        output: existsSync(output) ? readFileSync(output, 'utf8') : '' };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }

  it('makes one tool-free request and forwards only one structured result', () => {
    expect(simulate(200)).toEqual({ code: 0, calls: 1, output: 'report={"summary":"sample","findings":[]}\n' });
  });

  it('stops before calling with missing credentials or oversized input, and never retries HTTP failures', () => {
    expect(simulate(200, '')).toEqual({ code: 1, calls: 0, output: '' });
    expect(simulate(200, 'test-only', 'x'.repeat(4097))).toEqual({ code: 1, calls: 0, output: '' });
    for (const status of [401, 429, 503]) {
      expect(simulate(status)).toEqual({ code: 1, calls: 1, output: '' });
    }
  });
});
