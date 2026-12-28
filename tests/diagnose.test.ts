import { parallelJobs } from './preview-fixture';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { classify, diagnose, diagnostic, reviewRefs, verifiedMerge } from '../tools/workflow/diagnose';
import { compareLinks, tables } from '../tools/workflow/associations';

const run = {
  id: 42, path: '.github/workflows/check.yml', event: 'pull_request',
  head_sha: 'a'.repeat(40), run_attempt: 1, status: 'completed',
  conclusion: 'failure', pull_requests: [{ number: 7 }],
};
const preview = {
  id: 99, name: 'preview', conclusion: 'failure',
  steps: [
    { name: 'Install locked dependencies', conclusion: 'success' },
    { name: 'Run full preview checks', conclusion: 'failure' },
    { name: 'Post checkout', conclusion: 'success' },
  ],
};

describe('read-only preview diagnostics', () => {
  it('uses the first failure and emits only bounded categories and verified identifiers', () => {
    const result = diagnostic(run, [preview], () => 'AssertionError: private example\n## fake heading');
    expect(result.label).toBe('assertion');
    expect(result.step).toBe('step 2');
    expect(JSON.stringify(result)).not.toMatch(/private example|fake heading|Post checkout/);
    const duplicate = diagnostic({ ...run, id: 43 }, [preview], () => 'AssertionError');
    expect(duplicate.key).toBe(result.key);
    const changed = diagnostic({ ...run, head_sha: 'b'.repeat(40) }, [preview], () => 'AssertionError');
    expect(changed.key).not.toBe(result.key);
  });

  it('falls back to a run-scoped observation if historical PR metadata is absent', () => {
    const old = { ...preview, steps: [{ name: 'Run pnpm exec playwright install --with-deps chromium', conclusion: 'failure' }] };
    const result = diagnostic({ ...run, pull_requests: [] }, [old], () => '');
    expect(result.label).toBe('browser');
    expect(result.key).toBe('run-42/' + run.head_sha + '/browser');
    expect(classify('Install locked dependencies', '')).toBe('dependencies');
    expect(classify('Install locked dependencies', 'HTTP 403')).toBe('access');
    expect(classify('Run pnpm check', 'ETIMEDOUT')).toBe('network');
    expect(classify('Run pnpm check', 'Run pnpm migrate, then review')).toBe('drift');
    expect(classify('unknown', '')).toBe('unknown');
  });

  it('diagnoses an isolated shard error without reading arbitrary jobs or reporting their text', () => {
    const jobs = parallelJobs();
    jobs[3].conclusion = jobs[3].steps[0].conclusion = 'failure';
    jobs[1].conclusion = jobs[1].steps[1].conclusion = 'failure';
    const result = diagnostic(run, jobs, id => {
      expect(id).toBe(jobs[1].id);
      return 'AssertionError: private example';
    });
    expect(result).toMatchObject({ step: 'browser_1 step 2', label: 'assertion' });
    expect(JSON.stringify(result)).not.toContain('private');
  });

  it('never attributes a later network failure to the first failing check', () => {
    const job = { ...preview, steps: [...preview.steps, { name: 'cleanup', conclusion: 'failure' }] };
    expect(diagnostic(run, [job], () => 'AssertionError\nECONNRESET').label).toBe('checks');
  });

  it('rejects unrelated, incomplete or ambiguous runs and invalid input before contacting GitHub', () => {
    for (const change of [{ path: 'other.yml' }, { status: 'queued' }, { conclusion: 'success' }, { head_sha: '# heading' }]) {
      expect(() => diagnostic({ ...run, ...change }, [preview], () => '')).toThrow();
    }
    expect(() => diagnostic(run, [preview, preview], () => '')).toThrow();
    expect(() => diagnose(['42', '--help'])).toThrow();
    expect(() => diagnose([])).toThrow();
  });

  it('runs only trusted code with read-only access and no artifact or dependency installation', () => {
    const yaml = parse(readFileSync('.github/workflows/diagnose.yml', 'utf8'));
    expect(yaml.permissions).toEqual({ actions: 'read', contents: 'read', 'pull-requests': 'read' });
    const job = yaml.jobs.diagnose;
    expect(job.permissions).toBeUndefined();
    expect(job.if).toContain("github.ref == 'refs/heads/main'");
    const [checkout, setup, report, engineering] = job.steps;
    expect(job.steps).toHaveLength(4);
    expect(checkout.uses).toMatch(/^actions\/checkout@[a-f0-9]{40}$/);
    expect(checkout.with.ref).toBe('${{ github.sha }}');
    expect(checkout.with['persist-credentials']).toBe(false);
    expect(setup.uses).toMatch(/^actions\/setup-node@[a-f0-9]{40}$/);
    expect(setup.with['package-manager-cache']).toBe(false);
    expect(report.run).not.toContain('${{');
    expect(engineering.if).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(engineering.if).toContain("github.event.workflow_run.event == 'pull_request'");
    expect(engineering.env).toEqual({ GH_TOKEN: '${{ github.token }}', RUN_ID: '${{ github.event.workflow_run.id }}' });
    expect(engineering.run).toBe('node tools/workflow/engineering-review.ts >> "$GITHUB_STEP_SUMMARY"');
    expect(checkout.with['sparse-checkout']).toContain('tools/workflow/engineering-review.ts');
  });
});

describe('independent checks of preview links', () => {
  const base = 'b'.repeat(40);
  const head = run.head_sha;
  const success = { ...run, conclusion: 'success',
    pull_requests: [{ number: 7, base: { ref: 'main', sha: base }, head: { sha: head } }] };
  const entries = (a: string[], b: string[]) =>
    [JSON.stringify({ id: 'a', preview: a }), JSON.stringify({ id: 'b', preview: b })].join('\n');
  const original = entries(['first', 'shared'], ['second', 'shared']);

  it('requires the same trusted base and tested head before comparing data', () => {
    expect(reviewRefs(success, base)).toEqual({ base, head, number: 7 });
    expect(() => reviewRefs(success, head)).toThrow();
    expect(() => reviewRefs({ ...success, head_sha: base }, base)).toThrow();
    expect(() => reviewRefs({ ...success, pull_requests: [] }, base)).toThrow();
    expect(() => reviewRefs({ ...success, event: 'push' }, base)).toThrow();
  });

  it('requires a unique successful preview with the expected parents and full check step', () => {
    const refs = reviewRefs(success, base);
    const merge = { sha: 'c'.repeat(40), parents: [base, head] };
    const step = { name: 'Run full preview checks', conclusion: 'success' };
    const job = { ...preview, conclusion: 'success', steps: [step] };
    expect(verifiedMerge(refs, [job], merge)).toBe(merge.sha);
    expect(verifiedMerge(refs, parallelJobs(), merge)).toBe(merge.sha);
    expect(() => verifiedMerge(refs, parallelJobs().slice(1), merge)).toThrow();
    expect(() => verifiedMerge(refs, [job], { ...merge, parents: [head, base] })).toThrow();
    for (const jobs of [[], [job, job], [preview], [{ ...job, steps: [] }],
      [{ ...job, steps: [{ ...step, conclusion: 'skipped' }] }]]) {
      expect(() => verifiedMerge(refs, jobs, merge)).toThrow();
    }
  });

  it('allows reorder and additions but detects dropped or swapped edges even if totals match', () => {
    const next = entries(['shared', 'first'], ['second', 'shared', 'new']).split('\n').reverse().join('\r\n');
    expect(compareLinks('entries', original, next)).toMatchObject({ retained: 4, added: 1 });
    for (const changed of [
      entries(['first'], ['second', 'shared']),
      entries(['second', 'shared'], ['first', 'shared']),
      entries(['first', 'first', 'shared'], ['second', 'shared']),
      original.split('\n')[0], original + '\n' + original, '{"id":"a","preview":"scalar"}', '',
    ]) expect(() => compareLinks('entries', original, changed)).toThrow();
  });

  it('does not treat optional scalar associations as arrays or an empty baseline as proof', () => {
    const linked = '{"id":"a","preview":"ref"}';
    const empty = '{"id":"a"}';
    for (const table of ['sources', 'measurements'] as const) {
      expect(compareLinks(table, linked, linked).retained).toBe(1);
      expect(() => compareLinks(table, linked, empty)).toThrow();
      expect(() => compareLinks(table, empty, linked)).toThrow();
      expect(() => compareLinks(table, linked, '{"id":"a","preview":["ref"]}')).toThrow();
    }
  });

  it('can read each real generated format without running the migration implementation', () => {
    for (const table of tables) {
      const rows = readFileSync('data/library/' + table + '.jsonl', 'utf8');
      expect(compareLinks(table, rows, rows).retained).toBeGreaterThan(0);
    }
  });
});
