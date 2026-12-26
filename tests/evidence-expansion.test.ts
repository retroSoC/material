import { expect, it } from 'vitest';
import { loadArchive, validateArchive } from '../tools/archive';
import { digest, drafts, revisions } from '../tools/editorial/batch';
import { tapeoutIndex, tapeoutSummary } from '../tools/tapeouts';
import { locate } from '../site/src/lib/atlas';

const data = loadArchive();
it('isolates nested draft fields between reads', () => {
  const first = drafts('.').get('tt02')!.row;
  const original = digest(first);
  (first.progress as {note:{en:string}}[])[0].note.en = 'Mutated in memory';
  expect(digest(drafts('.').get('tt02')!.row)).toBe(original);
});
it('keeps early dates and both project histories traceable', () => {
  const dates = new Map(data.events.map((e) => [e.id, e.on]));
  expect(dates.get('or1k-manual-public')).toBe('2001-04-07');
  expect(dates.get('opensparc-t1-rtl')).toBe('2006-03');
  expect(dates.get('pulp-start')).toBe('2013');
  expect(dates.get('ieda-chip-002-tapeout')).toBe('2022-08-12');
  expect(dates.get('ics55-release')).toBe('2025-10');
  expect(data.events.find((e) => e.id === 'latch-up-2025')?.end).toBeUndefined();
  const points = locate(data);
  expect(points.length).toBeGreaterThanOrEqual(46);
  expect(points.find((i) => i.event.id === 'tampere-chip-course')?.point.role).toBe('institution');
  expect(points.find((i) => i.event.id === 'orconf-2012')?.point.region).toBe('se');
});

it('keeps counted submissions distinct from progress, shipment and evidence dates', () => {
  const rows = tapeoutIndex(data);
  const row = (id: string) => rows.find((r) => r.run.id === id)!;
  expect(row('tt02').metric?.value).toBe(165);
  expect(row('tt02').run.progress?.[0].note.en).toContain('164');
  expect(row('tt03').metric?.value).toBe(100);
  expect(row('tt03').run.progress?.map((p) => p.stage)).toEqual(['submitted','shipped']);
  expect(row('tt10').run.progress?.map((p) => p.stage)).toEqual(['planned','cancelled']);
  expect(row('ttihp27a').run.process).toBe('IHP SG13CMOS5L');
  expect(row('ttihp26b').run.process).toBe('IHP SG13G2');
  const domestic = row('ecos-55-first');
  expect(domestic.events.map((e) => e.id)).toContain('ecos-first-results');
  expect(tapeoutSummary([domestic]).submissions).toBeNull();
  expect(domestic.run.progress?.at(-1)?.note.zh).toContain('异常');
  expect(data.tapeouts.filter((r) => r.processSource?.endsWith('-pdk-config'))).toHaveLength(14);
  const change = structuredClone(data);
  change.tapeouts.find((r) => r.id === 'tt10')!.progress![0].stage = 'tested';
  expect(() => validateArchive(change)).toThrow('unsupported stage');
  const test = structuredClone(data);
  test.tapeouts.find((r) => r.id === 'tt02')!.progress![0].source = 'tt01-report';
  expect(() => validateArchive(test)).toThrow('missing stage evidence');
});

it('binds stage translations independently from facts', () => {
  const mock = {name:'fixture',data:structuredClone(data),wiki:{},glossary:digest('terms'),ui:digest('ui')};
  const initial = revisions(mock);
  const stage = mock.data.tapeouts.find((r) => r.id === 'tt02')!.progress![0];
  stage.note.en += ' Test';
  const edited = revisions(mock);
  expect(edited.en).not.toBe(initial.en);
  expect(edited.zh).toBe(initial.zh);
  expect(edited.facts).toBe(initial.facts);
  stage.asOf = '2023';
  expect(revisions(mock).facts).not.toBe(initial.facts);
});

it('allows only sourced, versioned edges between distinct named participants', () => {
  expect(data.events.flatMap((e) => e.technologyLinks ?? []).length).toBeGreaterThanOrEqual(10);
  const draft = structuredClone(data);
  const e = draft.events.find((v) => v.id === 'librelane-3')!;
  const edge = e.technologyLinks![0];
  expect(e.technologyLinks!.map((t) => t.target)).toContain('yosys');
  edge.source = 'tt01-report';
  expect(() => validateArchive(draft)).toThrow('missing technical evidence');
  edge.source = e.sources[0];
  edge.target = e.entity;
  expect(() => validateArchive(draft)).toThrow('another participant');
  edge.target = 'yosys';
  e.technologyLinks!.push({...edge});
  expect(() => validateArchive(draft)).toThrow('duplicate technical link');
});
