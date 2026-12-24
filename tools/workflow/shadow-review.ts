// Pure assessment. Inputs come from an independent verifier, never PR text.
// A decision is an observation and carries no write or merge authority.
export type Family = 'inventory' | 'tool' | 'replay' | 'other';
export type Observation = {
  family: Family;
  base: string;
  head: string;
  revision: string;
  observedAt: number;
  validUntil: number;
  current: boolean;
  protected: boolean;
  preview: boolean;
  independent: boolean;
  inScope: boolean;
  evidence: boolean;
  normal: boolean;
  counterexample: boolean;
  rollback: boolean;
  budget: boolean;
};

const hash = (s: string) => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);

export function assess(input: Observation, now: number) {
  const { base, head, family, revision } = input;
  const record = { base, head, family, revision, observedAt: input.observedAt, assessedAt: now };
  const stop = (reason: string) => ({ ...record, decision: 'hold' as const, reason });
  if (!hash(base) || !hash(head) || head === base || revision !== base ||
    !Number.isSafeInteger(now) || !Number.isSafeInteger(input.observedAt) ||
    !Number.isSafeInteger(input.validUntil) || input.observedAt > now ||
    input.validUntil <= now || input.validUntil - input.observedAt > 600000) return stop('stale');
  if (!['inventory', 'tool', 'replay'].includes(family)) return stop('governance');
  if (input.evidence !== true) return stop('missing');
  if (input.protected !== true || input.current !== true) return stop('authority');
  if (input.preview !== true || input.independent !== true) return stop('verification');
  if (input.inScope !== true) return stop('scope');
  if (input.budget !== true) return stop('budget');
  if (input.normal !== true || input.counterexample !== true || input.rollback !== true) return stop('coverage');
  return { ...record, decision: 'eligible' as const, reason: 'verified' };
}

type Evidence = {
  assessment: ReturnType<typeof assess>;
  outcome: 'accept' | 'reject' | 'unknown';
  decidedAt: number;
  intervention: boolean;
  minutes: number;
};

export function compare(samples: Evidence[]) {
  const seen = new Set<string>();
  const byFamily = new Map<Family, { total: number; falseAllow: number; falseHold: number;
    missing: number; interventions: number; minutes: number; confirmed: number }>();
  for (const sample of samples) {
    const { family, base, head, observedAt, assessedAt, decision, reason } = sample.assessment;
    const key = [base, head].join('/');
    if (seen.has(key) || !hash(base) || !hash(head) || !Number.isSafeInteger(sample.decidedAt) ||
      !Number.isSafeInteger(observedAt) || !Number.isSafeInteger(assessedAt) ||
      assessedAt < observedAt || sample.decidedAt <= assessedAt ||
      !['inventory', 'tool', 'replay', 'other'].includes(family) ||
      !['eligible', 'hold'].includes(decision) || !['accept', 'reject', 'unknown'].includes(sample.outcome) ||
      (decision === 'eligible' && (reason !== 'verified' || family === 'other' ||
        sample.assessment.revision !== base || base === head)) ||
      (decision === 'hold' && !['stale', 'governance', 'missing', 'authority', 'verification',
        'scope', 'budget', 'coverage'].includes(reason)) ||
      typeof sample.intervention !== 'boolean' ||
      !Number.isFinite(sample.minutes) || sample.minutes < 0) throw new Error('Invalid comparison');
    seen.add(key);
    const row = byFamily.get(family) ?? { total: 0, falseAllow: 0, falseHold: 0,
      missing: 0, interventions: 0, minutes: 0, confirmed: 0 };
    row.total++;
    if (reason === 'missing' || sample.outcome === 'unknown') row.missing++;
    if (decision === 'eligible' && sample.outcome === 'reject') row.falseAllow++;
    if (decision === 'hold' && sample.outcome === 'accept') row.falseHold++;
    if (decision === 'eligible' && sample.outcome === 'accept') row.confirmed++;
    if (sample.intervention) row.interventions++;
    row.minutes += sample.minutes;
    byFamily.set(family, row);
  }
  return Object.fromEntries(byFamily);
}
