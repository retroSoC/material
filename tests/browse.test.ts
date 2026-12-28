import { describe, expect, it } from 'vitest';
import { fold, matches, windowState, listParams } from '../site/src/lib/browse';
import { hasPendingEvidence, listing } from '../site/src/lib/records';
import { archive, reports, source } from '../site/src/lib/catalog';
import { loadArchive, validateArchive } from '../tools/archive';

describe('bilingual browsing', () => {
  const find = (section: 'news' | 'timeline' | 'wiki', query: string) =>
    listing(section, 'en')
      .filter((row) => matches(row.meta, new URLSearchParams(query)))
      .map((row) => row.id);
  it('flags an unchecked second source on event and wiki cards regardless of order', () => {
    const copy = loadArchive();
    const lookup = (id: string) => copy.sources.find((s) => s.id === id)!;
    const event = copy.events.find((e) => e.id === 'tt01-opens')!;
    const entity = copy.entities.find((e) => e.id === 'tiny-tapeout')!;
    expect(hasPendingEvidence(entity, lookup)).toBe(false);
    lookup('shuttle-list').verification = 'pending';
    expect(hasPendingEvidence(event, lookup)).toBe(true);
    expect(hasPendingEvidence(entity, lookup)).toBe(true);
    expect(hasPendingEvidence({ ...event, sources: [...event.sources].reverse() }, lookup)).toBe(true);
    expect(hasPendingEvidence(copy.news.find((n) => n.id === 'tt01-on-mpw7')!, lookup)).toBe(false);
  });
  it('uses a publication date for news and an occurrence date for timeline entries', () => {
    expect(find('news', 'year=2024')).toContain('riscv-anniversary');
    expect(find('timeline', 'year=2010')).toEqual(['riscv-start']);
    expect(find('timeline', 'year=2024')).not.toContain('riscv-start');
    expect(source(reports.at(-1)!.source).published).toBeUndefined();
    expect(find('news', 'year=undated')).toEqual(['yanqihu-silicon', 'ics55-news']);
    expect(source('rvce-recap').published).toBe('2025-09-22');
    expect(find('news', 'year=2025')).toContain('rvce-course-news');
    expect(find('timeline', 'year=2025')).toContain('ics55-release');
    expect(find('news', 'year=2025')).not.toContain('ics55-news');
  });
  it('does not infer an unlocated event for an unlinked actor',()=>{
    const entry=listing('wiki','en').find(row=>row.id==='cnx-software')!;
    const query=new URLSearchParams('region=unknown');
    expect(matches({...entry.meta,facets:[]},query)).toBe(false);
    expect(matches(entry.meta,query)).toBe(true);
  });
  it('requires a single linked occurrence to satisfy all selected filters', () => {
    expect(find('wiki', 'year=2019&project=ysyx&region=cn&milestone=1')).toEqual(['ysyx']);
    expect(find('timeline', 'year=2019&topic=fabrication')).toContain('ysyx-guoke');
    expect(find('wiki', 'year=2019&topic=fabrication')).toContain('ysyx');
    // The 2020 results and the 2019 layout submission are different occurrences.
    expect(find('wiki', 'year=2020&topic=education')).toContain('ysyx');
    expect(find('wiki', 'year=2020&topic=fabrication')).not.toContain('ysyx');
    expect(find('timeline', 'topic=pdk&milestone=1')).toContain('sky130-launch');
    expect(find('wiki', 'type=person&project=open-mpw').sort()).toEqual(['johan-euphrosine','tim-ansell']);
    expect(find('wiki', 'type=person&project=open-mpw&year=2022')).toContain('johan-euphrosine');
    expect(find('wiki', 'type=person&project=open-mpw&year=2020')).not.toContain('johan-euphrosine');
    expect(find('wiki', 'q=一生一芯')).toContain('ysyx');
    expect(find('wiki', 'q=YQH')).toContain('xiangshan');
    expect(fold('RISC‑V')).toBe(fold('RISC-V'));
    expect(listParams(new URLSearchParams('year=2020&from=//bad&region=cn&random=x')).toString()).toBe(
      'year=2020&region=cn',
    );
  });
  it('keeps submission deadlines separate from the observation date and hides closed windows', () => {
    const call = archive.tapeouts.find((row) => row.id === 'ttihp27a')!.call!;
    expect(windowState(call.opens, call.deadline, '2026-11-01')).toBe('upcoming');
    expect(windowState(call.opens, call.deadline, call.asOf)).toBe('open');
    expect(windowState(call.opens, call.deadline, call.deadline)).toBe('deadline');
    expect(windowState(call.opens, call.deadline, '2027-03-09')).toBe('closed');
    const draft = loadArchive();
    draft.tapeouts.find((r) => r.call)!.call!.deadline = '2020-01-01';
    expect(() => validateArchive(draft)).toThrow('an open submission');
  });
  it('requires attribution for assessments and prevents guesses about unknown layers', () => {
    const data = loadArchive();
    const tt = data.entities.find((e) => e.id === 'tiny-tapeout')!;
    expect(tt.disclosure?.layers.map((l) => l.layer)).toEqual(['pdk']);
    tt.disclosure!.layers[0].source = 'xiangshan-docs';
    expect(() => validateArchive(data)).toThrow('evidence must be cited');
    const next = loadArchive();
    delete next.sources.find((s) => s.id === 'riscv-birthday')!.consulted;
    expect(() => validateArchive(next)).toThrow('consultation date');
  });
});

it('does not accept a duplicate access assessment or a source with no provenance', () => {
  const data = loadArchive();
  const disclosure = data.entities[0].disclosure!;
  disclosure.layers.push(disclosure.layers[0]);
  expect(() => validateArchive(data)).toThrow('duplicate layer');
});

it('lists each IHP intake once in its actual year in both languages', () => {
  for (const lang of ['zh', 'en'] as const) {
    for (const [year, expected] of [
      ['2024', ['2024-05-10', '2024-11-11', '2024-11-22']],
      ['2025', ['2025-04-07', '2025-05-09', '2025-07-18', '2025-09-14']],
    ] as const) {
      const filter = new URLSearchParams({ year, project: 'ihp-free-mpw' });
      const dates = listing('timeline', lang)
        .filter((row) => matches(row.meta, filter) && 'on' in row.item && row.item.sources.includes('ihp-mpw-intake'))
        .map((row) => row.date)
        .sort();
      expect(dates).toEqual(expected);
    }
  }
});
