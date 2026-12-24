import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { readFileSync } from 'node:fs';
import { consumedWrite, executed, rankSignals, verifyOrigin, weeklyDecision } from '../tools/workflow/maintenance';
import { inventory } from '../tools/workflow/automation-policy';

describe('offline inventory scheduling', () => {
  it('counts failed writes across bases and refuses missing or skipped execution', () => {
    const name = 'Reserve a unique branch and publish verified inventory';
    const job = (conclusion: string) => [{ name: 'maintenance', conclusion: 'success', steps: [{ name, conclusion }] }];
    expect(consumedWrite(job('failure'))).toBe(true);
    expect(consumedWrite(job('skipped'))).toBe(false);
    expect(executed(job('skipped'), 'maintenance', [name])).toBe(false);
    expect(executed(job('success'), 'maintenance', [name])).toBe(true);
    expect(executed(job('success'), 'maintenance', ['another step'])).toBe(false);
    expect(executed([], 'maintenance', [name])).toBe(false);
  });

  it('rejects an abandoned draft, a later stop, an unrelated run and missing writer execution', () => {
    const base = 'a'.repeat(40);
    const at = (s: number) => new Date(1000 * s).toISOString();
    const run = { id: 12, actor: { id: 13957314 }, head_sha: base, head_branch: 'main',
      path: '.github/workflows/material-writer.yml', display_title: 'Material writer - maintain',
      event: 'schedule', run_attempt: 1, status: 'completed', conclusion: 'success',
      created_at: at(2), updated_at: at(5) };
    const flow = { state: 'active', updated_at: at(1) };
    const jobs = [{ name: 'maintenance', conclusion: 'success',
      steps: [{ name: 'Open one draft and await separate checks', conclusion: 'success' }] }];
    verifyOrigin(base, at(3), 12, run, jobs, [flow, flow]);
    for (const change of [{ id: 13 }, { conclusion: 'failure' }, { head_sha: 'b'.repeat(40) },
      { event: 'pull_request' }, { run_attempt: 2 }, { actor: { id: 123 } }]) {
      expect(() => verifyOrigin(base, at(3), 12, { ...run, ...change }, jobs, [flow, flow])).toThrow();
    }
    expect(() => verifyOrigin(base, at(3), 12, run, [], [flow, flow])).toThrow();
    expect(() => verifyOrigin(base, at(3), 12, run, jobs, [flow, { ...flow, updated_at: at(4) }])).toThrow();
    expect(() => verifyOrigin(base, at(6), 12, run, jobs, [flow, flow])).toThrow();
  });

  const input = { baseline: true, pending: 0, recent: 0, duplicate: false, drift: true, failure: false, budget: 1 };
  it('launches once for measured drift and stops on duplicate work, regressions or exhaustion', () => {
    expect(weeklyDecision(input)).toBe('refresh');
    for (const change of [{ baseline: false }, { pending: 1 }, { recent: 1 }, { duplicate: true },
      { drift: false }, { failure: true }, { budget: 0 }, { budget: 2 }]) {
      expect(weeklyDecision({ ...input, ...change })).not.toBe('refresh');
    }
  });

  it('keeps an unobserved port 4382 risk out of the work queue', () => {
    const port = { area: 'contention' as const, impact: 2, minutes: 10, events: 0 };
    const inventory = { area: 'inventory' as const, impact: 1, events: 5, minutes: 9 };
    expect(rankSignals([port, inventory])).toEqual(['inventory']);
    expect(rankSignals([{ ...port, events: 4 }, inventory])).toEqual(['contention', 'inventory']);
    expect(rankSignals([{ ...port, events: 4, impact: 0 }])).toEqual([]);
  });

  it('stops on unsupported YAML instead of reporting a partial list', () => {
    for (const extra of ['steps: [{uses: "org/action@main"}]', '  "uses": "org/action@main"', '  uses: |']) {
      expect(() => inventory(new Map([['demo.yml', '- uses: a/b@' + 'a'.repeat(40) + '\n' + extra]]))).toThrow();
    }
  });

  it('keeps automatic work opt-in and separates proposal, branch and merge credentials', () => {
    const get = (name: string) => parse(readFileSync('.github/workflows/material-' + name + '.yml', 'utf8'));
    const writer = get('writer'), merger = get('merge');
    const job = writer.jobs.maintenance;
    for (const stage of [job, merger.jobs.merge]) {
      expect(stage.if).toContain('MATERIAL_MAINTENANCE');
      expect(stage.if).toContain('github.ref_protected');
      expect(stage.steps[0].with.ref).toBe('${{ github.sha }}');
      expect(stage.steps[0].with['persist-credentials']).toBe(false);
      expect(JSON.stringify(stage)).not.toContain('OPENAI_API_KEY');
      for (const step of stage.steps) {
        if (step.uses) expect(step.uses).toMatch(/@[a-f0-9]{40}$/);
        if (step.run) expect(step.run).not.toContain('${{');
      }
    }
    expect(job.steps[3].with['permission-contents']).toBe('write');
    expect(job.steps[3].with['permission-pull-requests']).toBeUndefined();
    expect(job.steps[5].with['permission-contents']).toBeUndefined();
    expect(job.steps[5].with['permission-pull-requests']).toBe('write');
    expect(merger.jobs.merge.steps[3].if).toContain('steps.preflight.outputs.admit');
    expect(job.steps[3].with['client-id']).not.toBe(merger.jobs.merge.steps[3].with['client-id']);
  });
});
