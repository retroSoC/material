import { parallelJobs } from './preview-fixture';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { operator, repo } from '../tools/workflow/authority';
import { inspectSources } from '../tools/workflow/engineering-review';
import { bindPull, engineeringFiles, parseTicket, verifyEvidence } from '../tools/workflow/merge-gate';

const base = 'a'.repeat(40), head = 'b'.repeat(40);
const now = Date.parse('2026-01-01T01:00:00Z');
const ticket = { repository: repo, target: 'main', base, head, pr: 1, preview: 21, review: 33, expiresAt: now + 600000 };
const pull = {
  number: 1, user: { id: operator }, state: 'open', draft: false, mergeable: true, changed_files: 1,
  merge_commit_sha: 'c'.repeat(40), base: { sha: base, ref: 'main', repo: { full_name: repo } },
  head: { sha: head, ref: 'dev/assessment', repo: { full_name: repo } },
};
const passed = { status: 'completed', conclusion: 'success' };
const preview = {
  ...passed, id: 21, head_sha: head, path: '.github/workflows/check.yml', event: 'pull_request',
  head_branch: pull.head.ref, display_title: 'preview', run_attempt: 1, check_suite_id: 7, pull_requests: [pull],
  created_at: new Date(now - 120000).toISOString(), updated_at: new Date(now - 60000).toISOString(),
};
const review = { ...preview, id: 33, head_sha: base, head_branch: 'main', path: '.github/workflows/diagnose.yml',
  event: 'workflow_run', display_title: 'Review preview 21 attempt 1', created_at: new Date(now - 50000).toISOString() };
const [quality, first, second, job] = parallelJobs();
const diagnosis = { ...job, name: 'diagnose',
  steps: [{ name: 'Report failure category or verify protected associations', conclusion: 'success' },
    { name: 'Inspect new engineering tools and paired tests from trusted main', conclusion: 'success' }] };
const check = { ...passed, id: 42, name: 'preview', head_sha: head, check_suite: { id: 7 }, app: { id: 15368 } };

describe('protected independent merge', () => {
  it('binds exact authorization, including expiration, repository, base and head', () => {
    const parse = (change: object) => parseTicket(JSON.stringify({ ...ticket, ...change }), base, now);
    expect(parse({})).toEqual(ticket);
    for (const change of [{ base: head }, { head: base }, { target: 'dev' }, { repository: 'fork' },
      { expiresAt: now }, { expiresAt: now + 600001 }, { review: 21 }, { admin: true }]) {
      expect(() => parse(change)).toThrow();
    }
    bindPull(ticket, pull, now);
    for (const change of [{ state: 'closed' }, { draft: true }, { mergeable: false }, { number: 2 },
      { user: { id: 7 } }, { head: { ...pull.head, sha: base } }, { base: { ...pull.base, sha: head } },
      { head: { ...pull.head, repo: { full_name: 'fork' } } }]) {
      expect(() => bindPull(ticket, { ...pull, ...change }, now)).toThrow();
    }
    expect(() => bindPull(ticket, pull, ticket.expiresAt)).toThrow();
  });

  it('refuses governance, workflows, renames and partial file lists', () => {
    const f = { filename: 'tests/example.test.ts', status: 'added' };
    const tool = { filename: 'tools/workflow/example.ts', status: 'added' };
    engineeringFiles(2, [tool, f]);
    expect(() => engineeringFiles(2, [tool, { ...f, status: 'modified' }])).toThrow();
    expect(() => engineeringFiles(1, [f])).toThrow();
    expect(() => engineeringFiles(2, [f])).toThrow();
    for (const filename of ['.github/workflows/check.yml', 'tools/workflow/authority.ts', 'data/foo',
      'tools/workflow/merge-gate.ts', 'tests/../approval.ts', 'AGENTS.md']) {
      expect(() => engineeringFiles(2, [f, { ...tool, filename }])).toThrow();
    }
    expect(() => engineeringFiles(1, [{ ...f, previous_filename: 'tools/a.ts' }])).toThrow();
  });

  it('inspects candidate source and test bytes without executing them', () => {
    const pure = 'export function result(value: boolean) { return value; }';
    const tests = "import { it, expect } from 'vitest';\nimport { result } from '../tools/workflow/example';\n" +
      "it('passes', () => expect(result(true)).toBe(true));\nit('blocks', () => expect(result(false)).toBe(false));";
    inspectSources('example', pure, tests);
    for (const extra of ['process.env', 'import("node:fs")', 'fetch(url)', 'require("fs")']) {
      expect(() => inspectSources('example', pure + extra, tests)).toThrow();
    }
    for (const change of [tests.replace('it(', 'it.skip('), tests.replace('example', 'other'), '']) {
      expect(() => inspectSources('example', pure, change)).toThrow();
    }
  });

  it('requires the original successful actions, jobs, execution steps and independent review', () => {
    const verify = (p = preview, r = review, j = [job], d = [diagnosis], c = [check]) =>
      verifyEvidence(ticket, p, r, [quality, first, second, ...j], d, c, now);
    verify();
    expect(() => verify(preview, review, [{ ...job, id: 0 }], [diagnosis], [{ ...check, id: 0 }])).toThrow();
    expect(() => verify({ ...preview, check_suite_id: 0 }, review, [job], [diagnosis],
      [{ ...check, check_suite: { id: 0 } }])).toThrow();
    expect(() => verify(preview, review, [job], [{ ...diagnosis, steps: diagnosis.steps.slice(0, 1) }])).toThrow();
    for (const conclusion of ['failure', 'skipped', 'cancelled', 'neutral', 'timed_out', '']) {
      expect(() => verify({ ...preview, conclusion })).toThrow();
      expect(() => verify(preview, { ...review, conclusion })).toThrow();
      expect(() => verify(preview, review, [{ ...job, steps: [job.steps[0], { ...job.steps[1], conclusion }] }])).toThrow();
      expect(() => verify(preview, review, [job], [{ ...diagnosis, conclusion }])).toThrow();
      expect(() => verify(preview, review, [job], [diagnosis], [{ ...check, conclusion }])).toThrow();
    }
    for (const change of [{ id: 2 }, { path: 'other' }, { event: 'workflow_dispatch' },
      { run_attempt: 2 }, { head_sha: base }, { pull_requests: [] }, { created_at: 'invalid' },
      { created_at: new Date(now - 7300000).toISOString() }]) {
      expect(() => verify({ ...preview, ...change })).toThrow();
    }
    expect(() => verify(preview, { ...review, display_title: 'Review preview 22 attempt 1' })).toThrow();
    for (const checks of [[], [check, check], [{ ...check, app: { id: 9 } }],
      [{ ...check, check_suite: { id: 4 } }], [{ ...check, id: 7 }]]) {
      expect(() => verify(preview, review, [job], [diagnosis], checks)).toThrow();
    }
  });

  it('separates merge credentials from writing and inspection', () => {
    const config = parse(readFileSync('.github/workflows/material-merge.yml', 'utf8'));
    expect(Object.keys(config.on).sort()).toEqual(['schedule', 'workflow_dispatch']);
    expect(() => bindPull(ticket, { ...pull, user: { id: 373065434 } }, now)).toThrow();
    bindPull(ticket, { ...pull, user: { id: 373065434 } }, now, true);
    expect(() => bindPull(ticket, pull, now, true)).toThrow();
    expect(config.permissions).toEqual({});
    const merge = config.jobs.merge;
    expect(merge.environment).toEqual({ name: 'material-merge', deployment: false });
    expect(merge.if).toContain('MATERIAL_MERGE_MODE');
    expect(merge.steps[0].with.ref).toBe('${{ github.sha }}');
    expect(merge.steps[2].env.APP_TOKEN).toBeUndefined();
    expect(merge.steps[3].with).toEqual({ 'client-id': 'Iv23liNTQPCVL13Zhlgi',
      owner: 'retroSoC', repositories: 'material', 'permission-contents': 'write' });
    expect(merge.steps[4].env.APP_TOKEN).toBe('${{ steps.merger.outputs.token }}');
    for (const step of merge.steps) {
      if (step.uses) expect(step.uses).toMatch(/@[a-f0-9]{40}$/);
      if (step.run) expect(step.run).not.toMatch(/\$\{\{|--admin|pnpm/);
    }
  });
});
