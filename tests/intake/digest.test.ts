import { expect, it } from 'vitest';
import { history, issue } from '../../tools/editorial/history';
import { candidates } from '../../tools/editorial/review';
import { fixture } from '../editorial-fixture';
import { bounds, classify, renderDigest, selectEntries } from '../../tools/intake/digest';

const log = history('.').slice(0, 64);
it('keeps imprecise and unknown dates separate from the reporting window', () => {
  const week = bounds('week', '2026-01-03');
  expect(week.since).toBe('2025-12-28');
  expect(classify('2026-01', week)).toBe('uncertain');
  expect(classify('2025', week)).toBe('uncertain');
  expect(classify('2026', bounds('year', '2026-12-31'))).toBe('in');
  expect(classify('2024-02', bounds('month', '2024-02-29'))).toBe('in');
  expect(classify(undefined, week)).toBe('undated');
});

it('separates publication dates from late additions and respects withdrawal of the latest release', () => {
  const week = selectEntries(log, 64, 'week', '2026-12-26');
  expect(week.changes.filter((c) => c.id === 'rvce-course-news')).toEqual([
    { id: 'rvce-course-news', revision: 43, type: 'correction' },
  ]);
  expect(week.news.some((n) => n.id === 'yosys-072-news')).toBe(false);
  expect(week.changes.filter((c) => c.id === 'yosys-072-news')).toHaveLength(1);
  const month = selectEntries(log, 64, 'month', '2026-12-31');
  expect(month.news.filter((n) => n.id === 'yosys-072-news')).toHaveLength(1);
  for (const lang of ['zh', 'en'] as const) {
    const body = renderDigest(month, lang);
    expect(body).toContain('yosys-072-source');
    expect(body).toContain('/' + lang + '/news/yosys-072-news/');
    expect(renderDigest(month, lang)).toBe(body);
  }
  const next = issue(log.at(-1), {
    kind: 'withdraw',
    target: 'yosys-072-source',
    editor: 'Fixture',
    reason: 'test',
  });
  const after = [...log, next];
  expect(() => selectEntries(after, 64, 'year', '2026-12-31')).toThrow('withdrawn');
  const text = renderDigest(selectEntries(after, 65, 'year', '2026-12-31'), 'zh');
  expect(text).not.toContain('yosys-072');
}, 60000);
it('gives Blit a bounded, traceable bilingual shortlist', () => {
  const brief = selectEntries(log, 64, 'blit', '2026-12-31');
  expect(() => renderDigest(brief, 'zh-tw')).toThrow('No reviewed Taiwan translation');
  for (const lang of ['zh', 'en'] as const) {
    const text = renderDigest(brief, lang);
    expect(text.match(/### /g)).toHaveLength(5);
    expect(text).toContain(brief.history);
    expect(text).toContain('https://');
  }
}, 30000);

it('renders Taiwan and Japanese digests only from a reviewed batch', () => {
  const f = fixture();
  try {
    f.decide('tt01');
    const entry = issue(undefined, candidates(f.root, f.state(), ['tt01'], 'Isolated digest fixture'));
    const selection = selectEntries([entry], 1, 'year', '2022-12-31');
    const digest = renderDigest(selection, 'zh-tw');
    expect(digest).toContain('開源晶片年度回顧');
    expect(digest).toContain('本機草稿，尚未發布');
    expect(digest).toContain('/zh-tw/news/tt01-on-mpw7/');
    expect(digest).toContain(selection.news[0].summary['zh-tw']);
    const japanese=renderDigest(selection,'ja');
    expect(japanese).toContain('/ja/news/tt01-on-mpw7/');
    expect(japanese).toContain(selection.news[0].summary.ja);
    expect(digest).not.toContain('undefined');
    expect(renderDigest(selectEntries([entry], 1, 'blit', '2022-09-30'), 'zh-tw')).toContain('選題依據');
  } finally {
    f.cleanup();
  }
}, 30000);
