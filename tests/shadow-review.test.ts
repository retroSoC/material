import { describe, expect, it } from 'vitest';
import { assess, compare, type Observation } from '../tools/workflow/shadow-review';

const base = 'a'.repeat(40);
const item: Observation = {
  family: 'inventory', base, head: 'b'.repeat(40), revision: base,
  observedAt: 10, validUntil: 100, current: true, protected: true,
  preview: true, independent: true, inScope: true, evidence: true, normal: true,
  counterexample: true, rollback: true, budget: true,
};

describe('independent preliminary decisions', () => {
  it('accepts complete observations but confers no authority', () => {
    for (const family of ['inventory', 'tool', 'replay'] as const) {
      const result = assess({ ...item, family }, 11);
      expect(result.decision).toBe('eligible');
      expect(result).not.toHaveProperty('canWrite');
      expect(result).not.toHaveProperty('canMerge');
    }
  });

  it('holds every single missing condition and changed policy', () => {
    for (const key of ['current', 'protected', 'preview', 'independent', 'inScope', 'evidence',
      'normal', 'counterexample', 'rollback', 'budget']) {
      for (const value of [false, undefined, 'true']) {
        expect(assess({ ...item, [key]: value }, 11).decision).toBe('hold');
      }
    }
    for (const change of [{ family: 'other' as const }, { revision: item.head }, { base: item.head },
      { head: 'main' }, { observedAt: 12 }, { validUntil: 11 }, { validUntil: 600011 }]) {
      expect(assess({ ...item, ...change }, 11).decision).toBe('hold');
    }
  });

  it('keeps unsupported and uncertain outcomes visible by family', () => {
    const sample = { assessment: assess(item, 11), minutes: 3, intervention: true,
      decidedAt: 12, outcome: 'accept' as const };
    const change = (letter: string, extra: Partial<Observation>) =>
      assess({ ...item, head: letter.repeat(40), ...extra }, 11);
    const result = compare([sample, { ...sample, assessment: change('c', {}), outcome: 'reject' },
      { ...sample, assessment: change('d', { preview: false }) },
      { ...sample, assessment: change('e', { evidence: false }), outcome: 'unknown' },
      { ...sample, assessment: change('f', { family: 'tool' }), outcome: 'unknown' }]);
    expect(result.inventory).toEqual({ total: 4, minutes: 12, interventions: 4,
      confirmed: 1, missing: 1, falseAllow: 1, falseHold: 1 });
    expect(result.tool.missing).toBe(1);
    expect(() => compare([sample, sample])).toThrow();
    expect(() => compare([{ ...sample, decidedAt: 10 }])).toThrow();
    expect(() => compare([{ ...sample, decidedAt: 11 }])).toThrow();
    expect(() => compare([{ ...sample, assessment: assess(item, 13) }])).toThrow();
    for (const invalid of [{ revision: item.head }, { head: item.base }, { family: 'other' as const },
      { decision: 'hold' as const }, { reason: 'stale' }]) {
      expect(() => compare([{ ...sample, assessment: { ...sample.assessment, ...invalid } }])).toThrow();
    }
    expect(() => compare([{ ...sample, outcome: 'invalid' as never }])).toThrow();
    expect(() => compare([{ ...sample, intervention: 'no' as never }])).toThrow();
    expect(() => compare([{ ...sample, minutes: -1 }])).toThrow();
  });
});
