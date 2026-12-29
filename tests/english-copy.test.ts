import { expect, test } from 'vitest';
import { loadArchive, readWiki } from '../tools/archive';
import { knowledge } from '../site/src/lib/knowledge/library';
import { makeIndex } from '../site/src/lib/knowledge/search';
import { answer } from '../site/src/lib/knowledge/answer';

test('both English TT02 prompts keep the two counts tied to their respective evidence', () => {
  const data = loadArchive();
  const articles = readWiki(data);
  const wiki = Object.fromEntries(data.entities.map(({ id }) => [id, {
    zh: articles[id + '/zh.md'], 'zh-tw': articles[id + '/zh-tw.md'], en: articles[id + '/en.md'], ja: articles[id + '/ja.md'],
  }]));
  const db = knowledge({ ...data, wiki, versions: {}, revision: 1, updatedAt: '2026-01-01T00:00:00Z' });
  const index = makeIndex(db);
  const ask = (question: string) => answer(db, index, question, 'en');
  const result = ask('Why does TT02 list both 165 and 164?');
  expect(result.status).toBe('qualified');
  expect(result.claims.map(c => c.id)).toEqual(['tt02-projects', 'tt02']);
  expect(result.claims[0].text).toContain('165');
  expect(result.claims[0].evidence.map(s => s.id)).toContain('tt02-index');
  expect(result.claims[1].text).toContain('164 designs in the layout');
  expect(result.claims[1].evidence.map(s => s.id)).toContain('tt02-manufacture');
  expect(ask('Why do TT02 counts differ between 165 and 164?')).toEqual(result);
  expect(ask('Why does TT02 list both 165 and 166?').status).toBe('insufficient');
});
