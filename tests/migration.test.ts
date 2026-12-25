import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadArchive } from '../tools/archive';
import { parseLibrary, digest, normalize, citations, sourceKey } from '../tools/migration/parse';
import { consolidate } from '../tools/migration/consolidate';
import { readDate, postDay } from '../tools/migration/dates';
import { audit } from '../tools/migration/audit';
import { measurements } from '../tools/migration/measurements';
import { compileLibrary } from '../tools/migration/export';
import { restoreSource } from '../tools/migration/restore';

const raw = normalize(readFileSync('info.md', 'utf8'));
const preview = loadArchive();
const library = parseLibrary(raw);
const catalog = consolidate(library, preview);
const observations = measurements(catalog);
const auditResult = audit(library, catalog, preview);
const at = (line: number) => catalog.records.find((r) => r.start === line)!;
const entry = (id: string) => catalog.entries.find((e) => e.id === id)!;

describe('lossless intake', () => {
  it('partitions every source line and verifies the independent input fingerprints', () => {
    const lines = raw.trimEnd().split('\n');
    const hits = Array(lines.length).fill(0);
    for (const span of [...library.records, ...library.notes]) {
      expect(digest(lines.slice(span.start - 1, span.end).join('\n'))).toBe(span.hash);
      for (let n = span.start; n <= span.end; n++) hits[n - 1]++;
    }
    expect(lines).toHaveLength(2128);
    expect(hits.every((count) => count === 1)).toBe(true);
    expect(library.records).toHaveLength(715);
    expect(library.notes).toHaveLength(511);
    const matrix = library.notes.filter((n) => n.kind === 'heat');
    expect(matrix).toHaveLength(8);
    expect(matrix.every((row) => Object.keys(row.cells!).length === 6)).toBe(true);
    expect(library.notes.filter((n) => n.kind === 'appendix')).toHaveLength(18);
    expect(library.notes.filter((n) => n.kind === 'correction')).toHaveLength(4);
  });

  it('reproduces all files, including IDs, with LF or CRLF and refuses silent input drift', () => {
    const batch = compileLibrary(raw, preview);
    const windows = compileLibrary(raw.replaceAll('\n', '\r\n'), preview);
    expect(windows.artifacts).toEqual(batch.artifacts);
    expect(restoreSource(batch.artifacts)).toBe(raw);
    const corrupted = { ...batch.artifacts };
    const path = 'data/library/tapeout.jsonl';
    corrupted[path] = corrupted[path].replace('"designs":152', '"designs":999');
    expect(() => restoreSource(corrupted)).toThrow('info.md:147');
    expect(batch.manifest.counts).toEqual({
      milestone: 79,
      metric: 33,
      tapeout: 33,
      detail: 451,
      account: 119,
    });
    expect(batch.manifest.coverage).toEqual({
      total: 2128,
      recordLines: 1617,
      supplement: 57,
      structure: 454,
      heatCells: 40,
    });
    expect(() => compileLibrary(raw.replace('2022-08-17', '2022-08-18'), preview)).toThrow(
      'info.md has changed',
    );
    expect(() => parseLibrary(raw.replace('  - **要点**', '  - **摘要**'))).toThrow(/info.md:215/);
  });

  it('rejects competing IDs for a single intake source instead of overwriting the reviewed link', () => {
    const copy = structuredClone(preview);
    const article = copy.sources.find((s) => s.id === 'vlsi-signoff')!;
    copy.sources.push({ ...article, id: 'duplicate-analysis', url: article.url + '?utm_source=test' });
    expect(() => consolidate(library, copy)).toThrow('duplicate intake source: vlsi-signoff and duplicate-analysis');
  });

  it('preserves every original occurrence of a matched public source, including shared milestones', () => {
    const byId = new Map(preview.sources.map((s) => [s.id, s]));
    const records = new Map(catalog.records.map((r) => [r.id, r]));
    for (const source of catalog.sources) {
      if (!source.preview) continue;
      const published = byId.get(source.preview)!;
      expect(sourceKey(published.url)).toBe(source.key);
      for (const id of source.records) {
        const { start, end } = records.get(id)!;
        const span = start === end ? String(start) : start + '-' + end;
        expect(published.lines, published.id).toContain(span);
      }
    }
  });

  it('resolves every record, citation and reverse link without conflating topics and source URLs', () => {
    const sources = new Map(catalog.sources.map((s) => [s.id, s]));
    expect(sources.size).toBe(455);
    for (const row of catalog.records) {
      expect(row.targets.length).toBeGreaterThan(0);
      for (const target of row.targets) expect(entry(target).records).toContain(row.id);
      for (const ref of row.sources) expect(sources.get(ref)?.records).toContain(row.id);
    }
    expect(at(831).sources).toHaveLength(2);
    expect(at(1833).sources).toHaveLength(2);
    expect(at(16).sources).toEqual(at(264).sources);
    expect(citations('[Wiki](https://en.wikipedia.org/wiki/Magic_(software))')[0].url).toBe(
      'https://en.wikipedia.org/wiki/Magic_(software)',
    );
    expect(sourceKey('https://twitter.com/Sample/status/123?s=1')).toBe(
      sourceKey('https://x.com/sample/status/123'),
    );
    expect(sourceKey('https://wiki.f-si.org/index.php?title=One')).not.toBe(
      sourceKey('https://wiki.f-si.org/index.php?title=Two'),
    );
    expect(at(23).sources).toEqual(at(42).sources);
    expect(at(23).targets).not.toEqual(at(42).targets);
    expect(at(300).targets).toEqual(['opentitan-announcement']);
    expect(at(726).targets).toEqual(['opentitan-freeze', 'opentitan-tapeout']);
    expect(entry('opentitan-freeze').date).toBe('2023-06');
    expect(entry('opentitan-tapeout').date).toBe('2023');
    expect(at(726)).toMatchObject({ date: { raw: expect.stringContaining('2023-11') } });
    expect(at(409).targets).toEqual(['yanqihu-tapeout', 'yanqihu-return']);
    expect(at(409)).toMatchObject({
      continent: '亚洲',
      region: '中国',
      categories: ['教育/学术', '个人/社区'],
    });
  });
});

describe('deduplication and conflict decisions', () => {
  it('uses one measurement for the TT01 submissions and one for Chipathon participants', () => {
    expect(entry('tt01').records).toHaveLength(4);
    expect(observations.filter((m) => m.target === 'tt01' && m.field === 'designs')).toMatchObject([
      { value: 152 },
    ]);
    expect(entry('chipathon-2023').records).toHaveLength(5);
    expect(observations.filter((m) => m.target === 'chipathon-2023' && m.field === 'teams')).toMatchObject([
      { value: 12 },
    ]);
    expect(observations.filter((m) => m.target === 'tt-usa-2024')).toMatchObject([
      { value: 250, qualifier: 'about', alsoReported: [{ qualifier: 'at-least' }] },
    ]);
    expect(observations.filter((m) => m.field === 'tape-in')).toHaveLength(7);
    expect(at(89).targets).toEqual(at(1460).targets);
    expect(entry('shenzhen-meetup').date).toBe('2026-11-11');
    expect(at(1460)).toMatchObject({ date: { raw: '2026-12-09' } });
  });

  it('does not infer successful production from an empty, announced or cancelled run', () => {
    expect(at(149)).toMatchObject({ designs: 100, starred: true, inheritedFrom: 143 });
    expect(at(154)).toMatchObject({ deadline: null, host: null, status: 'undated' });
    expect(at(156)).toMatchObject({ status: 'cancelled', designs: null });
    expect(at(179)).toMatchObject({
      status: 'open',
      asOf: '2026-12-23',
      deadline: '2027-03-08',
      designs: null,
    });
    expect(at(1122).targets).toEqual(['retrosoc-plan']);
    expect(observations.some((m) => m.target === 'tt10' || m.target === 'ttihp27a')).toBe(false);
  });

  it('keeps handle aliases together without collapsing unrelated people in the same row', () => {
    expect(at(2010).targets).toEqual(at(2030).targets);
    expect(at(1984).targets).toEqual(at(2054).targets);
    expect(at(2009).targets).toEqual(['x-yosyshq']);
    expect(at(1985).targets).toHaveLength(2);
    expect(at(2096).targets).not.toContain('x-mshalan');
    expect(catalog.sources.find((s) => s.preview === 'tt10-post')?.indexRefs).toEqual(at(1967).targets);
  });

  it('quarantines conflicting fields, including evidence outside the collection window', () => {
    const holds = auditResult.issues.filter((i) => i.status === 'hold');
    expect(holds).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'echiphub-start', lines: [87, 1541, 2115] }),
        expect.objectContaining({ code: 'ecos-cores', lines: [75, 119, 1421, 1448] }),
        expect.objectContaining({ code: 'after-collection', lines: [5, 1486] }),
      ]),
    );
    expect(entry('echiphub-scl').date).toBeUndefined();
    expect(auditResult.candidates.length).toBeGreaterThan(0);
    expect(auditResult.candidates.every((p) => p.decision)).toBe(true);
    expect(auditResult.issues.some((i) => i.code === 'designs')).toBe(false);
  });

  it('detects a changed cross-section count instead of reconciling it silently', () => {
    const altered = structuredClone(catalog);
    const r = altered.records.find((r) => r.start === 155);
    if (r?.kind !== 'tapeout') throw new Error('missing fixture');
    r.designs = 400;
    expect(() => audit(library, altered, preview)).toThrow('preview measurement mismatch: tt09-projects');

    // Even if the published count were changed too, the three independent intake rows must disagree.
    const edited = structuredClone(preview);
    const metric = edited.metrics.find((m) => m.id === 'tt09-projects');
    if (!metric) throw new Error('missing TT09 metric');
    expect(metric.value).toBe(369);
    metric.value = r.designs;
    const conflicts = audit(library, altered, edited).issues.filter((i) => i.code === 'designs');
    expect(conflicts.map((issue) => issue.lines)).toEqual([[57, 155], [115, 155], [1057, 155]]);
    expect(conflicts.every((issue) => issue.status === 'hold')).toBe(true);
  });
});

describe('date semantics', () => {
  it('keeps notes, day ranges, month precision, updates and unknown times distinct', () => {
    expect(readDate('2026-02-28~03-01').parts).toMatchObject([{ from: '2026-02-28', to: '2026-03-01' }]);
    expect(readDate('2022-07-07~09').parts[0].to).toBe('2022-07-09');
    expect(readDate('2023-08~09').parts[0].to).toBe('2023-09');
    expect(readDate('2023–2025').parts[0].to).toBe('2025');
    expect(readDate('2026-11-24 / 11-26（工作坊）').parts[1].from).toBe('2026-11-26');
    expect(at(1686)).toMatchObject({ date: { parts: [{ note: '（活动）' }, { note: '（页面更新）' }] } });
    expect(at(226)).toMatchObject({ date: { parts: [] } });
    expect(at(503)).toMatchObject({ date: { parts: [{ precision: 'year', note: '年春季学期' }] } });
    expect(() => readDate('2026-02-29')).toThrow('invalid calendar');
    expect(() => readDate('2026-05~03')).toThrow('invalid date range');
    expect(postDay('x:1889856202001273007')).toBe('2025-02-13');
  });
});
