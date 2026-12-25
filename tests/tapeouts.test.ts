import { describe, expect, it } from 'vitest';
import { loadArchive, validateArchive } from '../tools/archive';
import { tapeoutIndex, tapeoutSummary } from '../tools/tapeouts';

const data = loadArchive();
const rows = tapeoutIndex(data);
const find = (id: string) => rows.find(row => row.run.id === id)!;

describe('shuttle accounting', () => {
  it('counts a measured run once across host, events, reports and repeated selections', () => {
    const tt = find('tt01');
    expect(tt.host?.id).toBe('mpw7');
    expect(find('mpw7').children.map(r => r.id)).toContain('tt01');
    expect(tt.dates).toEqual(['2022-08-17', '2022-09-01']);
    expect(tt.reports.filter(r => r.id === 'tt01-on-mpw7')).toHaveLength(1);
    expect(tapeoutSummary([tt, find('mpw7'), tt])).toEqual({
      records: 2, statuses: { host: 1, submitted: 1, open: 0, cancelled: 0 },
      measured: 1, submissions: 152, gaps: { dates: [], process: [], submissions: [] },
    });
  });

  it('distinguishes unknown, zero and inapplicable counts and preserves date precision', () => {
    expect(find('tt03').dates).toEqual(['2023-04']);
    expect(find('tt10').years).toEqual([]);
    expect(find('tt10').events.map(e => e.kind)).toContain('plan');
    expect(find('ttihp27a').years).toEqual(['2026', '2027']);
    expect(tapeoutSummary([find('tt10'), find('ttihp27a')])).toMatchObject({
      measured: 0, submissions: null, gaps: { dates: ['tt10'], submissions: [] },
    });
    const tt = find('tt01');
    expect(tapeoutSummary([{ ...tt, metric: undefined }])).toMatchObject({
      measured: 0, submissions: null, gaps: { submissions: ['tt01'] },
    });
    expect(tapeoutSummary([{ ...tt, metric: { ...tt.metric!, value: 0 } }])).toMatchObject({
      measured: 1, submissions: 0,
    });
  });

  it('keeps a host and its siblings independent when a linked run is omitted', () => {
    const host = find('ws-run-3');
    const removed = host.children[0].id;
    const next = tapeoutIndex({ ...data, tapeouts: data.tapeouts.filter(t => t.id !== removed) });
    expect(next.find(t => t.run.id === host.run.id)?.children).toEqual(host.children.slice(1));
    expect(tapeoutSummary(next).submissions).toBe(tapeoutSummary(rows).submissions! - find(removed).metric!.value);
  });

  it('rejects a non-host parent and unsupported manufacturing claims', () => {
    const draft = structuredClone(data);
    draft.tapeouts.find(t => t.id === 'tt01')!.parent = 'tt10';
    draft.events.find(e => e.id === 'retrosoc-plan')!.kind = 'tapeout';
    expect(() => validateArchive(draft)).toThrow('parent must be a host');
    expect(() => validateArchive(draft)).toThrow('hardware result conflicts with cancelled');
  });

  it('compares schedule endpoints only when their precision establishes an inversion', () => {
    const draft = structuredClone(data);
    const open = draft.events.find(e => e.id === 'tt01-opens')!;
    open.on = '2022-09';
    expect(() => validateArchive(draft)).not.toThrow();
    open.on = '2022-10';
    expect(() => validateArchive(draft)).toThrow('opening after final deadline for tt01');
  });

  it('checks additional events even when the call has a valid pair of dates', () => {
    expect(find('ttihp27a').dates).toEqual(['2026-12-10', '2027-03-08']);
    const draft = structuredClone(data);
    const event = draft.events.find(e => e.id === 'ttihp-call')!;
    event.on = '2028-01-02';
    expect(() => validateArchive(draft)).toThrow('opening after final deadline for ttihp27a');
    event.kind = 'deadline';
    event.on = '2025-12';
    expect(() => validateArchive(draft)).toThrow('opening after final deadline for ttihp27a');
  });
});
