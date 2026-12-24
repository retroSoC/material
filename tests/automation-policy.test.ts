import { readFileSync } from 'node:fs';
import { activeRun } from '../tools/workflow/authority';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { authorizeCategory, exactReport, inventory, inventoryOnly, reportPath, sameRemainder } from '../tools/workflow/automation-policy';

const base = 'a'.repeat(40), head = 'b'.repeat(40);
const file = { filename: reportPath, status: 'added' };
const state = { files: [file], count: 1, base, head, policy: base, ready: true, review: true,
  active: true, expiresAt: 200, checked: 100, open: 1 };
const proof = { normal: true, counterexample: true, rollback: true };

describe('independent action inventory', () => {
  it('revokes an older admission across a stop, re-enable cycle or cancelled job', () => {
    const flow = { state: 'active', updated_at: '2026-01-01T10:00:00Z' };
    const run = { status: 'in_progress', created_at: '2026-01-01T10:01:00Z' };
    activeRun(flow, run);
    expect(() => activeRun({ ...flow, state: 'disabled_manually' }, run)).toThrow();
    expect(() => activeRun(flow, { ...run, status: 'cancelled' })).toThrow();
    for (const value of ['bad', run.created_at, '2026-01-01T10:02:00Z']) {
      expect(() => activeRun({ ...flow, updated_at: value }, run)).toThrow();
    }
  });

  it('derives a stable report from pinned actions, retaining every workflow and count', () => {
    const ref = 'actions/checkout@' + base;
    const line = '  - uses: ' + ref + ' # v7';
    const input = new Map([['b.yml', line], ['a.yml', line + '\r\n' + line.replace('- ', '  ')]]);
    const result = inventory(input);
    expect(inventory(new Map([...input].reverse()))).toBe(result);
    expect(JSON.parse(result).actions).toEqual([{ ref, workflows: { 'a.yml': 2, 'b.yml': 1 } }]);
    expect(exactReport(null, result, result)).toBe(true);
    for (const wrong of ['', result + ' ', result.replace('checkout', 'other')]) {
      expect(exactReport(null, wrong, result)).toBe(false);
    }
    expect(exactReport(result, result, result)).toBe(false);
    for (const invalid of ['- uses: actions/checkout@main', '- uses: ./candidate', '']) {
      expect(() => inventory(new Map([['a.yml', invalid]]))).toThrow();
    }
  });

  it('requires exactly one normal, unchanged-scope artifact and no other Git tree change', () => {
    expect(inventoryOnly([file], 1)).toBe(true);
    for (const change of [{ previous_filename: 'other' }, { status: 'removed' },
      { filename: 'tools/workflow/automation-policy.ts' }]) {
      expect(inventoryOnly([{ ...file, ...change }], 1)).toBe(false);
    }
    const row = { path: 'other', sha: head, type: 'blob', mode: '100644', size: 16 };
    const before = new Map([['other', row]]);
    expect(sameRemainder(before, new Map([...before, [reportPath, row]]))).toBe(true);
    for (const change of [{ mode: '120000' }, { type: 'commit' }, { sha: base }]) {
      expect(sameRemainder(before, new Map([['other', { ...row, ...change }]]))).toBe(false);
    }
    expect(sameRemainder(before, new Map())).toBe(false);
  });

  it('re-evaluates every admission, including work queued before a stop or policy change', () => {
    expect(authorizeCategory(state, proof).decision).toBe('eligible');
    expect(() => authorizeCategory(state, proof, 'replay')).toThrow();
    const replay = { ...state, files: [{ filename: 'tools/workflow/replay.ts', status: 'modified' }] };
    expect(authorizeCategory(replay, proof, 'replay').decision).toBe('eligible');
    expect(() => authorizeCategory(replay, proof)).toThrow();
    for (const change of [{ active: false }, { policy: head }, { checked: 200 }, { open: 2 },
      { ready: false }, { review: false }, { count: 2 }, { files: [] }, { base: head }]) {
      expect(() => authorizeCategory({ ...state, ...change }, proof)).toThrow();
    }
    for (const field of ['normal', 'counterexample', 'rollback']) {
      expect(() => authorizeCategory(state, { ...proof, [field]: false })).toThrow();
      expect(() => authorizeCategory(replay, { ...proof, [field]: false }, 'replay')).toThrow();
    }
    const workflow = parse(readFileSync('.github/workflows/material-merge.yml', 'utf8'));
    expect(workflow.jobs.merge.if).toContain("vars.MATERIAL_MERGE_MODE == 'category'");
    expect(workflow.jobs.merge.concurrency['cancel-in-progress']).toBe(false);
  });
});
