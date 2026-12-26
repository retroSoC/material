import { expect, test } from 'vitest';
import { interfaceRevision, read } from '../tools/editorial/batch';
import { history, replay } from '../tools/editorial/history';
import { approvedIssues, parseIssues, stats } from '../site/src/lib/insights';
import { bounds, classify } from '../tools/intake/digest';

const data = replay(history('.').slice(0, 68)).data;
const text = read('data/insights.yaml');

test('all three editorial windows use digest precision and count background separately', () => {
  const issues = approvedIssues(data, text);
  expect(issues.map((i) => i.period)).toEqual(['month', 'week', 'year']);
  for (const issue of issues) {
    const totals = stats(data, issue);
    const dates = bounds(issue.period, issue.until);
    expect(totals.events).toBe(data.events.filter((e) => classify(e.on, dates) === 'in').length);
    expect(totals.news).toBe(
      data.news.filter(
        (n) => classify(data.sources.find((s) => s.id === n.source)?.published, dates) === 'in',
      ).length,
    );
  }
  expect(stats(data, issues[0])).toMatchObject({ events: 10, news: 4, undated: 2, uncertain: 2 });
  expect(stats(data, issues[1])).toMatchObject({ events: 20, news: 8 });
  expect(stats(data, issues[2])).toMatchObject({ events: 85, news: 34 });
});

test('removing or correcting referenced evidence hides that edition of the article only', () => {
  const copy = structuredClone(data);
  const missing = copy.sources.find((s) => s.id === 'ecos-results')!;
  missing.url = 'https://example.org/correction';
  expect(approvedIssues(copy, text).map((i) => i.period)).toEqual(['week', 'year']);
  copy.sources = copy.sources.filter((s) => s.id !== missing.id);
  expect(approvedIssues(copy, text)).toHaveLength(2);
  copy.events = copy.events.filter((e) => e.id !== 'yosys-072-release');
  expect(approvedIssues(copy, text).map((i) => i.period)).toEqual(['year']);
  const invalid = parseIssues(text);
  expect(interfaceRevision('.', text)).not.toBe(interfaceRevision('.', text.replace('从开放 PDK', '从 PDK')));
  const wrongDate = structuredClone(invalid);
  wrongDate[0].until = '2026-09-01';
  expect(approvedIssues(data, JSON.stringify(wrongDate))).toHaveLength(2);
  invalid[0].title.en = '';
  expect(() => parseIssues(JSON.stringify(invalid))).toThrow();
  expect(() => parseIssues(JSON.stringify([invalid[1], invalid[1]]))).toThrow();
});
