import assert from 'node:assert/strict';
import { observation } from './collect';
import { applyBatch, emptyState, type State } from './state';
import { analyze, referenceData } from './match';
import type { Observation } from '../../schemas/intake';

// Derived from reviewed record IDs, with no downloaded articles in fixtures.
export function pilotRows(refs: ReturnType<typeof referenceData>) {
  const required = ['tt01-report', 'portugal-tt', 'tt10-post'];
  for (const report of refs.archive.news.filter((n) => n.events.includes('basilisk-release')))
    required.push(report.source);
  const ids = new Set(required);
  for (const s of refs.archive.sources) if (s.published?.length === 10 && ids.size < 30) ids.add(s.id);
  const rows = [...ids].map((id) => {
    const ref = refs.archive.sources.find((s) => s.id === id)!;
    assert(ref?.published);
    return observation(
      {
        feed: 'archive-example',
        nativeId: id,
        url: ref.url,
        language: 'en',
        published: ref.published,
        title: ref.name.en,
      },
      id,
    );
  });
  for (const language of ['zh', 'en'] as const) {
    const url =
      'https://docs.xiangshan.cc/zh-cn/latest/blog/2026/12/23/biweekly-118' +
      (language === 'en' ? '-en' : '') +
      '/';
    rows.push(
      observation(
        {
          feed: 'xiangshan-blog',
          nativeId: url,
          url,
          language,
          published: '2026-12-23',
          updated: '2026-12-24',
          title: language === 'en' ? 'XiangShan Biweekly 118' : '香山双周报 118',
        },
        'example',
      ),
    );
  }
  return rows;
}

export function replayRows(rows: Observation[], twice: boolean, refs = referenceData()) {
  const state = emptyState();
  const byFeed = Object.groupBy(rows, (o) => o.feed);
  const pass = () => {
    let added = 0,
      revised = 0;
    for (const [feed, items] of Object.entries(byFeed)) {
      const delta = applyBatch(state, feed, { rows: items!, holds: [] }, '2026-12-25T00:00:00.000Z');
      added += delta.added;
      revised += delta.revised;
    }
    return { added, revised };
  };
  const first = pass();
  const report = analyze(state, refs);
  const second = twice ? pass() : undefined;
  if (second) {
    assert.deepEqual(second, { added: 0, revised: 0 });
    assert.deepEqual(analyze(state, refs), report);
  }
  return { first, second, report };
}

export function replayPilot(fixture: string, twice: boolean, live: State) {
  const refs = referenceData();
  if (fixture !== 'pilot' && fixture !== 'local') throw Error('Expected --fixture pilot or local');
  const rows =
    fixture === 'pilot' ? pilotRows(refs) : Object.values(live.candidates).map((c) => c.revisions.at(-1)!);
  if (!rows.length) throw Error('No local observations');
  const { first, second, report } = replayRows(rows, twice, refs);
  return { fixture, revision: refs.revision, samples: rows.length, first, second, ...report.summary };
}
