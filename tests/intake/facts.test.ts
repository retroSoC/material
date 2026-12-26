import { expect, it } from 'vitest';
import { batchFacts, claimSchema, verifyFacts } from '../../tools/intake/facts';
import { observation } from '../../tools/intake/collect';
import { referenceData } from '../../tools/intake/match';
import { replayRows } from '../../tools/intake/pilot';

const refs = referenceData();
const release = observation(
  {
    feed: 'yosys-releases',
    nativeId: '102',
    title: 'Yosys synthesis release',
    url: 'https://github.com/YosysHQ/yosys/releases/tag/v91.0',
    language: 'en',
    published: '2026-12-15',
    updated: '2026-12-16',
  },
  'demo',
);
const groups = replayRows([release], false, refs).report.groups;
const metadata = [63, 'a'.repeat(64), 'b'.repeat(64)] as const;
const packet = batchFacts(groups, ...metadata);
const claim = packet.records[0].claims[0];
const check = (input: unknown) => verifyFacts(input, groups, new Set(['yosys']), ...metadata);
it('extracts a traceable release observation without claiming verification', () => {
  expect(check(packet).records[0]).toMatchObject({ entities: ['yosys'], topics: ['eda'] });
  expect(claim).toMatchObject({
    confidence: 'unverified',
    on: '2026-12-15',
    source: release.fingerprint,
    kind: 'announcement',
  });
  expect(claim.statement).toContain('v91.0');
});
it('validates calendar precision, negation, units, attribution and uncertain statements', () => {
  const c = {
    ...claim,
    negated: true,
    on: '2025-07',
    end: '2025-08',
    quantity: { value: 130, unit: 'nm' },
    confidence: 'conflict',
  };
  expect(claimSchema.parse(c)).toMatchObject(c);
  for (const patch of [
    { end: '2025' },
    { end: '2025-02' },
    { on: '2025-02-29' },
    { attribution: '' },
    { quantity: { value: 10, unit: '' } },
  ])
    expect(() => claimSchema.parse({ ...c, ...patch })).toThrow();
  const blank = claimSchema.parse({ ...claim, on: undefined });
  expect(blank.on).toBeUndefined();
});
it('refuses unknown entities, stale context, invented evidence and altered source dates', () => {
  for (const field of ['glossary', 'history'])
    expect(() => check({ ...packet, [field]: 'c'.repeat(64) })).toThrow();
  for (const patch of [
    { entities: ['made-up'] },
    { version: '1'.repeat(64) },
    { claims: [{ ...claim, source: '1'.repeat(64) }] },
    { sourceDates: [{ ...packet.records[0].sourceDates[0], published: '2026-12-16' }] },
  ])
    expect(() => check({ ...packet, records: [{ ...packet.records[0], ...patch }] })).toThrow();
  expect(
    check({ ...packet, records: [{ ...packet.records[0], proposed: ['new candidate'] }] }).records[0]
      .proposed,
  ).toHaveLength(1);
});
