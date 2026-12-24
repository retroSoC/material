import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { summary, weekly } from '../tools/workflow/retrospective';
import { compareBatches, summarize, type Goal } from '../tools/workflow/metrics';

const now = Date.parse('2026-01-20T00:00:00Z');
const date = (days: number) => new Date(now - days * 86400000).toISOString();
const event = { id: 1, path: '.github/workflows/material-writer.yml', created_at: date(1),
  run_started_at: date(1), updated_at: date(1), status: 'completed', conclusion: 'failure', run_attempt: 2 };
const plan = { hours: 168, kind: 'core' as const, target: 'merge' as const, maxRetries: 1, goals: ['one', 'two'] };
const goal: Goal = { id: 'one', kind: 'core', target: 'merge', started: date(13),
  events: ['correction', 'retry', 'conflict'], retiredRuns: [] };

describe('bounded operational retrospectives', () => {
  it('deduplicates runs and separates errors, cancellations, missing results and skipped work', () => {
    const result = weekly([event, event, { ...event, id: 2, conclusion: 'skipped' },
      { ...event, id: 3, created_at: date(7), conclusion: 'cancelled' },
      { ...event, id: 4, status: 'in_progress', conclusion: null },
      { ...event, id: 5, created_at: date(14) }], now, true);
    const writer = result.rows.find(row => row.name === 'material-writer')!;
    expect(writer.current).toMatchObject({ runs: 3, errors: 1, skipped: 1, pending: 1 });
    expect(writer.previous).toMatchObject({ runs: 1, cancelled: 1 });
    expect(summary(result, 'a'.repeat(40))).toContain('Incomplete evidence');
    const unknown = weekly([{ ...event, conclusion: null }], now, false);
    expect(unknown.truncated).toBe(true);
    expect(weekly([event], now, false, event.id).rows.every(row => row.current.runs === 0)).toBe(true);
    expect(unknown.rows.find(row => row.name === 'material-writer')!.current)
      .toMatchObject({ errors: 0, pending: 1 });
    expect(() => summary(result, 'untrusted')).toThrow();
  });

  it('compares equivalent registered windows while retaining unknown work in the denominator', () => {
    const first = summarize([goal], { ...plan, opened: date(14) }, now);
    const second = summarize([], { ...plan, opened: date(3) }, now);
    const result = compareBatches(first, second);
    expect(result.provisional).toBe(true);
    expect(result.earlier).toMatchObject({ selected: 2, unknown: 1, interventions: 1, retries: 1, conflicts: 1 });
    expect(result.later).toMatchObject({ unknown: 2, unattendedRate: null });
    expect(() => compareBatches(second, first)).toThrow();
    expect(() => compareBatches(first, { ...second, cohorts: ['maintenance/merge'] })).toThrow();
    expect(() => compareBatches(first, { ...second, observation: null })).toThrow();
    expect(() => compareBatches(first, summarize([], { ...plan, hours: 1, opened: date(3) }, now))).toThrow();
  });

  it('flags overlap even after closure and rejects reused PR or merge evidence', () => {
    const single = { ...plan, goals: ['one'] };
    const row = { ...goal, pr: { run: '123', sha: 'a'.repeat(40), pr: '7', at: date(12) } };
    const first = summarize([row], { ...single, opened: date(14) }, now);
    const overlap = summarize([goal], { ...single, opened: date(13) }, now);
    expect(compareBatches(first, overlap)).toMatchObject({ overlap: true, provisional: true });
    const reused = summarize([row], { ...single, opened: date(13) }, now);
    expect(() => compareBatches(first, reused)).toThrow(/both batches/);
    const next = summarize([{ ...goal, started: date(6) }], { ...single, opened: date(7) }, now);
    expect(compareBatches(first, next)).toMatchObject({ overlap: false, provisional: false });
  });

  it('keeps the deterministic report in the read-only job and out of the paid request path', () => {
    const workflow = parse(readFileSync('.github/workflows/inspect.yml', 'utf8'));
    const { collect, inspect } = workflow.jobs;
    const steps = collect.steps as { run?: string; env?: object; id?: string; if?: string }[];
    const review = steps.find(step => step.run?.includes('retrospective.ts'))!;
    expect(review.env).toEqual({ GH_TOKEN: '${{ github.token }}' });
    expect(steps.find(step => step.id === 'collect')!.if).toContain("inputs.scope != 'retrospective'");
    expect(steps.find(step => step.id === 'collect')!.if).toContain("vars.MATERIAL_AI_DISABLED != 'true'");
    expect(inspect.if).toContain("needs.collect.outputs.snapshot != ''");
  });
});
