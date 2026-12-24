import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { generatedDelta, requireFailure } from '../tools/workflow/remote-repair';
import { repair } from '../tools/workflow/repair';

const base = 'a'.repeat(40), head = 'b'.repeat(40);
const ticket = { task: 'test', pr: 17, base, head, scope: 'schema' as const, attempts: 1, expiresAt: 9000 };
const schema = { path: 'schemas/archive.schema.json', type: 'blob', size: 45, sha: base, mode: '100644' };
const migration = { ...schema, path: 'data/library/context.jsonl' };
const code = { ...schema, path: 'schemas/archive.ts' };
const tree = (...entries: typeof schema[]) => ({ truncated: false, tree: entries });
const before = tree(schema, migration, code);
const updated = { ...schema, sha: head };

describe('isolated repair pilot', () => {
  it('accepts bounded generated-only drift and rejects unrelated or incomplete changes', () => {
    expect(generatedDelta(ticket, before, tree(updated, migration, code)))
      .toEqual([{ original: schema, candidate: updated }]);
    for (const bad of [before, tree(updated, migration), tree(updated, migration, { ...code, sha: head }),
      tree(updated, { ...migration, sha: head }, code), tree(updated, migration, { ...code, mode: '100755' }),
      { ...tree(updated, migration, code), truncated: true }, tree(updated, updated, code),
      tree({ ...updated, size: 1024 ** 2 + 1 }, migration, code), tree({ ...updated, mode: '120000' }, migration, code),
      tree({ ...updated, path: 'tests/drift.test.ts' }, migration, code)]) {
      expect(() => generatedDelta(ticket, before, bad)).toThrow();
    }
    const both = tree(updated, { ...migration, sha: head }, code);
    expect(() => generatedDelta({ ...ticket, scope: 'both' }, before, both)).toThrow();
    expect(generatedDelta({ ...ticket, scope: 'both', attempts: 2 }, before, both)).toHaveLength(2);
  });

  it('requires one failed preview for this exact PR and base', () => {
    const pr = { number: 17, base: { ref: 'main', sha: base }, head: { sha: head } };
    const run = { id: 77, run_attempt: 1, event: 'pull_request', path: '.github/workflows/check.yml', status: 'completed',
      head_sha: head, conclusion: 'failure', pull_requests: [pr] };
    expect(requireFailure(ticket, [run])).toBe(77);
    for (const bad of [[], [run, run], ...[{ event: 'push' }, { path: 'other.yml' }, { head_sha: base },
      { status: 'in_progress' }, { run_attempt: 2 }, { conclusion: 'success' }, { conclusion: 'timed_out' }, { pull_requests: [] },
      { pull_requests: [{ ...pr, number: 18 }] }, { pull_requests: [{ ...pr, base: { ref: 'main', sha: head } }] },
    ].map(change => [{ ...run, ...change }])]) expect(() => requireFailure(ticket, bad)).toThrow();
  });

  it('never consumes a second generator when the owner allowed only one', async () => {
    const steps: string[] = [];
    await expect(repair({ scope: 'both', maxRepairs: 1, retryTransient: true, guard() {}, record() {},
      run(step) {
        steps.push(step);
        return step === 'validate' ? steps.includes('schema') ? 'migration' : 'schema' : 'passed';
      } })).rejects.toThrow('budget');
    expect(steps).toEqual(['install', 'validate', 'schema', 'validate']);
  });

  it('separates generator execution from both token jobs and transfers no artifacts', () => {
    const { jobs } = parse(readFileSync('.github/workflows/material-writer.yml', 'utf8'));
    expect(jobs.rebuild.needs).toBe('writer');
    expect(jobs.rebuild.permissions).toEqual({ actions: 'read', contents: 'read', 'pull-requests': 'read' });
    expect(jobs.publish.needs).toBe('rebuild');
    expect(jobs.publish.if).toContain("needs.rebuild.result == 'success'");
    for (const job of [jobs.rebuild, jobs.publish]) {
      expect(job.steps[0].with.ref).toBe('${{ github.sha }}');
      expect(job.steps[0].with['persist-credentials']).toBe(false);
      expect(job.if).toContain('MATERIAL_WRITER_MODE');
      expect(JSON.stringify(job)).not.toMatch(/download-artifact|upload-artifact|\.outputs\.(?!token)/);
    }
    expect(jobs.publish.environment).toEqual(jobs.writer.environment);
    expect(jobs.writer.steps[2].run).toContain('remote-repair.ts eligible');
    expect(jobs.publish.steps[2].env.APP_TOKEN).toBeUndefined();
    expect(jobs.publish.steps[2].run).toContain('remote-repair.ts preflight');
    expect(jobs.publish.steps[3].with).toEqual(jobs.writer.steps[3].with);
    expect(JSON.stringify(jobs.publish)).not.toMatch(/pnpm|npm |\.head\.sha/);
  });
});
