import { describe, expect, it } from 'vitest';
import { languages } from '../schemas/archive';
import { loadArchive, readWiki } from '../tools/archive';
import { parseIssues, approvedIssues } from '../site/src/lib/insights';
import { read } from '../tools/editorial/batch';
import { makeIndex } from '../site/src/lib/knowledge/search';
import { answer } from '../site/src/lib/knowledge/answer';
import { knowledge } from '../site/src/lib/knowledge/library';
import { foldChinese } from '../site/src/lib/chinese-query';
import { createTools } from '../tools/knowledge/tools';

const data = loadArchive();
const articles = readWiki(data);
const wiki = Object.fromEntries(data.entities.map(({id}) => [id, {
  zh: articles[id+'/zh.md'], 'zh-tw': articles[id+'/zh-tw.md'], en: articles[id+'/en.md'],
}]));
const db = knowledge({ ...data, wiki, versions: {}, revision: 1, updatedAt: '2026-01-01T00:00:00Z' });
const index = makeIndex(db);
const ask = (question: string) => answer(db, index, question, 'zh-tw');

describe('Taiwan Chinese publication inputs', () => {
  it('has independent copy including every wiki body, insight and stage', () => {
    expect(languages).toEqual(['zh', 'zh-tw', 'en']);
    expect(Object.keys(articles)).toHaveLength(3 * data.entities.length);
    const raw = read('data/insights.yaml');
    expect(approvedIssues(data, raw)).toEqual(parseIssues(raw));
    expect(wiki['tiny-tapeout']['zh-tw']).toContain('硬體描述語言');
    expect(wiki['tiny-tapeout']['zh-tw']).not.toContain('芯片');
    const run = data.tapeouts.find(t => t.id === 'tt01')!;
    expect(run.progress![0].note['zh-tw']).toContain('152');
    expect(run.status).toBe('submitted');
  });

  it('normalizes query variants without rewriting stored evidence or Simplified Chinese interrogatives', () => {
    for (const [first, second] of [
      ['雁棲湖','雁栖湖'], ['晶片','芯片'], ['硬體描述語言','硬件描述语言'], ['製程','工艺'],
    ]) {
      const ids = (query:string) => index.rank(query).map(hit => hit.entry.row.id);
      expect(ids(first).length).toBeGreaterThan(0);
      expect(ids(first)).toEqual(ids(second));
    }
    expect(foldChinese('什么')).toBe('什么');
    expect(foldChinese('什麼')).toBe('什么');
  });

  it('answers from the same source IDs as the tool interface, keeping dates and uncertainty', () => {
    const service = createTools({ ...db, languages, check() {} });
    for (const [question, status, id, detail] of [
      ['TT01 有多少件投稿？', 'answered', 'tt01-projects', '152'],
      ['TT01 有幾個投稿專案？', 'answered', 'tt01-projects', '152'],
      ['TT02 的 165 和 164 有何差異？', 'qualified', 'tt02-projects', '165'],
      ['TT01 採用哪種製程？', 'answered', 'tt01', 'SKY130'],
      ['TT01 的報導日期？', 'answered', 'tt01-on-mpw7', '2022-09-04'],
      ['香山雁棲湖何時投片？', 'answered', 'yanqihu-tapeout', '2021-07'],
      ['香山何時收到晶片？', 'answered', 'yanqihu-return', '2022-01'],
      ['計畫會場 openroad-vlsid', 'qualified', 'openroad-vlsid', '會場'],
      ['TT10 何時重新開放？', 'insufficient', 'tt10', '取消'],
    ]) {
      const result = ask(question);
      expect(result.status, question).toBe(status);
      expect(result.claims[0].id).toBe(id);
      expect(result.claims[0].text).toContain(detail);
      expect(result.claims[0].evidence.length).toBeGreaterThan(0);
      expect(service.call('ask',{question,lang:'zh-tw'})).toMatchObject({ revision:1, status, claims: result.claims });
    }
    expect(ask('TT01 是否已經完成製造？').status).toBe('insufficient');
    expect(ask('TT01 有幾個投稿專案完成製造？').status).toBe('insufficient');
    expect(ask('TT01 的成本是多少？').status).toBe('insufficient');
  });
});
