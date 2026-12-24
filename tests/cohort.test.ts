import { describe, expect, it } from 'vitest';
import { checkMembership, cohort, goal, record, summarize } from '../tools/workflow/metrics';

const start = '2026-01-01T00:00:00.000Z';
const close = Date.parse(start) + 3_600_000;
const batch = cohort.parse({ opened: start, hours: 1, maxRetries: 1,
  kind: 'maintenance', target: 'merge', goals: ['one', 'two', 'three', 'four', 'five', 'six'] });

function observation(id: string, pr: number) {
  const evidence = { pr: String(pr), at: '2026-01-01T00:10:00.000Z' };
  return goal.parse({ id, kind: batch.kind, target: batch.target, events: [], started: start,
    pr: { ...evidence, run: String(pr * 2), sha: 'a'.repeat(40) },
    merge: { ...evidence, run: String(pr * 2 + 1), sha: 'b'.repeat(40) } });
}

describe('registered intervention baseline', () => {
  it('counts original goals once, including missing, stopped and late observations', () => {
    const items = batch.goals.slice(0, 5).map((id, i) => observation(id, i + 1));
    record(items[0], 'retry');
    record(items[1], 'manual-merge');
    record(items[2], 'cancelled');
    record(items[3], 'retry');
    record(items[3], 'retry');
    items[4].merge!.at = new Date(close + 1).toISOString();
    expect(summarize(items, batch, close - 1).unattendedRate).toBeNull();
    const result = summarize(items, batch, close);
    expect(result).toMatchObject({
      total: 6, unknown: 1, verified: 3, interventions: 1, unattended: 1, unattendedRate: 1 / 6,
    });
    expect(result.rows.map(row => row.status)).toEqual(['verified', 'verified', 'cancelled', 'verified', 'timeout', 'unknown']);
    expect(result.rows[3]).toMatchObject({ overBudget: true });
    expect(result.rows[5]).toMatchObject({ human: null });
    expect(summarize([], batch, close)).toMatchObject({ total: 6, unknown: 6, unattended: 0 });
  });

  it('does not let splits, duplicated evidence or changed eligibility inflate a batch', () => {
    const item = observation('one', 1);
    expect(() => cohort.parse({ ...batch, goals: ['one', 'one'] })).toThrow();
    expect(() => checkMembership(batch, { ...item, id: 'one-child' })).toThrow();
    expect(() => checkMembership(batch, { ...item, target: 'pr' })).toThrow();
    expect(() => checkMembership(batch, { ...item, kind: 'core' })).toThrow();
    expect(() => checkMembership(batch, { ...item, started: '2025-12-31T23:00:00Z' })).toThrow();
    expect(() => summarize([item, { ...item, id: 'two' }], batch)).toThrow(/multiple/);
    const retired = observation('two', 2);
    record(retired, 'blocked');
    expect(() => summarize([retired, observation('one', 2)], batch)).toThrow(/multiple/);
  });

  it('closes the observation window and rejects impossible timestamps', () => {
    const item = observation('one', 1);
    expect(() => checkMembership(batch, item, close - 1)).not.toThrow();
    expect(() => checkMembership(batch, item, close)).toThrow(/window/);
    expect(() => checkMembership(batch, item, close + 1)).toThrow(/window/);
    expect(() => goal.parse({ ...item, started: new Date(close).toISOString() })).toThrow(/order/);
    expect(() => goal.parse({ ...item, merge: { ...item.merge, at: start } })).toThrow(/order/);
    item.merge!.at = new Date(close).toISOString();
    expect(summarize([item], batch, close).rows[0].status).toBe('timeout');
  });
});
