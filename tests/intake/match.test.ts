import { expect, it } from 'vitest';
import { referenceData, analyze } from '../../tools/intake/match';
import { pilotRows, replayRows } from '../../tools/intake/pilot';
import { applyBatch, emptyState } from '../../tools/intake/state';
import { observation } from '../../tools/intake/collect';
import { proofTemplate, renderProofs } from '../../tools/intake/proofs';

const refs = referenceData();
const rows = pilotRows(refs);
const { report, first, second } = replayRows(rows, true, refs);
const bySource = (id: string) => report.groups.find((g) => g.sources.includes(id))!;

it('replays over 30 items without a second insertion or revision', () => {
  expect(rows.length).toBeGreaterThanOrEqual(30);
  expect(first.added).toBe(rows.length);
  expect(second).toEqual({ added: 0, revised: 0 });
});

it('keeps a pair of XiangShan translations together without discarding the update date', () => {
  const pair = report.groups.find((g) => g.entries.length === 2)!;
  expect(pair.entries.map((o) => o.language).sort()).toEqual(['en', 'zh']);
  expect(pair.entries.every((o) => o.published === '2026-12-23' && o.updated === '2026-12-24')).toBe(true);
  const editions = rows.filter((r) => r.feed === 'xiangshan-blog');
  const other = { ...editions[0], url: editions[0].url.replace('118', '117') };
  expect(replayRows([other, editions[1]], false, refs).report.groups).toHaveLength(2);
});

it('preserves two workshop events, opening and closing dates, and two independent Basilisk sources', () => {
  expect(bySource('portugal-tt').events.sort()).toEqual(['lisbon-workshop', 'porto-workshop']);
  expect(bySource('portugal-tt').reports).toContain('portugal-news');
  expect(bySource('tt01-report').events).toEqual(expect.arrayContaining(['tt01-opens', 'tt01-closes']));
  const sources = report.groups.filter((g) => g.events.includes('basilisk-release'));
  expect(sources).toHaveLength(2);
  expect(new Set(sources.flatMap((g) => g.sources)).size).toBe(2);
  expect(bySource('tt10-post').events).toContain('retrosoc-plan');
  expect(refs.archive.tapeouts.find((r) => r.id === 'tt10')?.status).toBe('cancelled');
  expect(refs.archive.metrics.filter((m) => m.shuttle === 'tt10')).toHaveLength(0);
  expect(refs.archive.metrics.filter((m) => m.shuttle === 'tt01').map((m) => m.value)).toEqual([152]);
});

it('matches a canonical URL even when an article has a different native ID', () => {
  const sample = rows.find((r) => r.nativeId === 'portugal-tt')!;
  const other = {
    ...sample,
    nativeId: 'second-channel',
    url: sample.url.replace('://tiny', '://www.tiny') + '?utm_source=demo',
  };
  const { groups } = replayRows([sample, other], true, refs).report;
  expect(groups).toHaveLength(1);
  expect(groups[0].entries).toHaveLength(2);
  expect(groups[0].sources).toEqual(['portugal-tt']);
  expect(groups[0].intakeRows.length).toBeGreaterThan(0);
});

it('does not turn a matching shuttle into an automatic event merge or match unrelated deadlines', () => {
  const item = observation(
    {
      feed: 'tiny-news',
      nativeId: 'report',
      url: 'https://tinytapeout.com/news/ttihp26b-closes/',
      title: 'TTIHP26b shuttle closed with 123 designs',
      language: 'en',
      published: '2026-09-21',
    },
    'Fixture',
  );
  // The original bulletin now attests a shuttle stage. A different report
  // about the same shuttle must still take the candidate-event path.
  const [bulletin] = replayRows([item], false, refs).report.groups;
  expect(bulletin.route).toBe('known-source');
  expect(bulletin.sources).toEqual(['ttihp26b-news-91']);
  expect(bulletin.events).toEqual([]);
  const followup = observation({
    ...item,
    nativeId: 'secondary-report',
    url: 'https://tinytapeout.com/news/ttihp26b-fixture-followup/',
  }, 'Independent fixture');
  const [group] = replayRows([followup], false, refs).report.groups;
  expect(group.route).toBe('possible-event');
  expect(group.similar.map((m) => m.event)).toEqual(['ttihp26b-closes']);
  expect(group.events).toEqual([]);
});

it('does not regenerate rejected work or accept an empty trilingual template', () => {
  const state = emptyState();
  const selected = rows.filter((r) => r.feed === 'xiangshan-blog');
  applyBatch(state, 'xiangshan-blog', { rows: selected, holds: [] }, new Date().toISOString());
  const pending = analyze(state, refs);
  const form = proofTemplate(pending);
  expect(form.drafts).toHaveLength(1);
  expect(() => renderProofs(form, pending)).toThrow();
  Object.values(state.candidates)[0].status = 'rejected';
  expect(analyze(state, refs).groups[0].status).toBe('disputed');
  expect(() => proofTemplate(analyze(state, refs))).toThrow('No eligible groups');
});

it('binds private proofs to the approved baseline and exact draft version', () => {
  const state = emptyState();
  const seed = rows.find((r) => r.nativeId === 'tt01-report')!;
  const add = (content: string) =>
    applyBatch(state, seed.feed, { holds: [], rows: [observation(seed, content)] }, new Date().toISOString());
  add('one');
  const initial = analyze(state, refs);
  const pair = { zh: '试点', 'zh-tw': '試辦', en: 'Pilot', ja: '例' };
  const draft = {
    group: initial.groups[0].id,
    version: initial.groups[0].version,
    title: pair,
    summary: pair,
    review: pair,
  };
  const request = { revision: refs.revision, drafts: [draft] };
  expect(renderProofs(request, initial)).toContain('Unpublished');
  expect(renderProofs(request, initial)).toContain('試辦');
  expect(() => renderProofs({ ...request, drafts: [{ ...draft, summary: { zh: '试点', en: 'Pilot' } }] }, initial)).toThrow();
  expect(() => renderProofs({ ...request, revision: 0 }, initial)).toThrow();
  expect(() => renderProofs({ ...request, drafts: [draft, draft] }, initial)).toThrow();
  expect(() =>
    renderProofs({ ...request, drafts: [{ ...draft, title: { zh: '缺译' } }] }, initial),
  ).toThrow();
  add('two');
  const updated = analyze(state, refs);
  expect(updated.groups[0].route).toBe('revision');
  expect(() => renderProofs(request, updated)).toThrow('stale');
});
