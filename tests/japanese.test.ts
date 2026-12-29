import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { languages } from '../schemas/archive';
import { loadArchive, readWiki } from '../tools/archive';
import { kitIndex } from '../site/src/lib/profiles';
import { profileCopy } from '../tools/editorial/batch';
import { knowledge } from '../site/src/lib/knowledge/library';
import { makeIndex } from '../site/src/lib/knowledge/search';
import { answer } from '../site/src/lib/knowledge/answer';
import { createTools } from '../tools/knowledge/tools';
import { advance, feedItems, parseRules } from '../site/src/lib/follows';
import { datasetLanguages, trilingualContent } from '../site/src/lib/record-keys';
import { fold } from '../site/src/lib/browse';
import { correctionDraft } from '../site/src/lib/correction';

const data = loadArchive();
const bodies = readWiki(data);
const wiki = Object.fromEntries(data.entities.map(({ id }) => [id, {
  zh: bodies[id + '/zh.md'], 'zh-tw': bodies[id + '/zh-tw.md'],
  en: bodies[id + '/en.md'], ja: bodies[id + '/ja.md'],
}]));
const db = knowledge({ ...data, wiki, versions: {}, revision: 106, updatedAt: '2026-01-01T00:00:00Z' },
  { from:105, revision:106, added:[], removed:[], modified:[], invalidated:[] },
  undefined, kitIndex(data, profileCopy('.')));
const index = makeIndex(db);
const ask = (question: string) => answer(db, index, question, 'ja');
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

describe('Japanese reader', () => {
  it('preserves exact identifiers, folds kana and width only for matching', () => {
    expect(languages).toEqual(['zh','zh-tw','en','ja']);
    expect(Object.keys(bodies)).toHaveLength(data.entities.length * 4);
    expect(new Set(['テープアウト','ﾃｰﾌﾟｱｳﾄ','てーぷあうと','流片','投片'].map(fold)).size).toBe(1);
    expect(fold('ＴＴ０２')).toBe(fold('tt02'));
    expect(fold('ＴＴ０２')).not.toBe(fold('TT20'));
    for(const word of ['XiangShan','香山','YQH','雁棲湖','雁栖湖']){
      expect(index.rank(word,{},'entities').some(r=>r.entry.row.id==='xiangshan')).toBe(true);
    }
    expect(ask('Verilog シミュレーターとは何ですか？').claims[0]?.id).toBe('verilator');
    expect(ask('中国科学院大学とは何ですか？').claims.map(c=>c.id)).not.toContain('ysyx');
    const hits=index.rank('テープアウト').map(r=>r.entry.row.id);
    expect(hits.length).toBeGreaterThan(0);
    expect(index.rank('ﾃｰﾌﾟｱｳﾄ').map(r=>r.entry.row.id)).toEqual(hits);
  });
  it('presents examples as examples without equating categories with project names',()=>{
    for (const [term, id] of [['PDK','sky130'],['SRAMコンパイラ','openram'],['Verilog シミュレーター','verilator'],['シリコンルートオブトラスト','opentitan'],['三重化（TMR）','tmrx']]){
      const result=ask(term+'とは何ですか？');
      expect(result.status,term).toBe('qualified');
      expect(result.claims[0]?.id).toBe(id);
      expect(result.note).toContain('具体例');
    }
    expect(ask('Verilatorとは何ですか？').status).toBe('answered');
  });
  it('answers the Japanese examples from the same records and citations as the CLI and MCP', () => {
    const tools=createTools({...db,languages,check(){}});
    for(const [question, status] of [
      ['TT02の165件と164件は、それぞれ何を数えたものですか？','qualified'],
      ['TT02への応募件数を教えてください。','answered'],
      ['TT10の募集はいつ再開されますか？','insufficient'],
      ['ＴＴ０２の応募件数は何件ですか？','answered'],
      ['TT02 の 165 件と 164 件の違いは何ですか？','qualified'],
      ['OpenLane が対応する PDK は？','qualified'],
      ['TT10 の募集はいつ再開しますか？','insufficient'],
      ['Yosys と OpenROAD の両方を使った設計例は？','answered'],
      ['RTL の一部だけを公開しているプロジェクトは？','answered'],
      ['spasics-launch の場所','answered'],
      ['basilisk-release の機関','answered'],
      ['openroad-vlsid の予定会場','qualified'],
      ['TT01 の製造プロセスは何ですか？','answered'],
    ]){
      const result=ask(question);
      expect(result.status,question).toBe(status);
      expect(result.claims.length,question).toBeGreaterThan(0);
      for(const claim of result.claims)expect(claim.evidence.length,question).toBeGreaterThan(0);
      expect(tools.call('ask',{question,lang:'ja'})).toMatchObject({status,claims:result.claims});
    }
    expect(ask('spasics-launch の場所').claims.map(c=>c.id)).toEqual(expect.arrayContaining(['geo-spasics-launch-us','geo-spasics-launch-hu']));
    expect(ask('openroad-vlsid の会場').status).toBe('insufficient');
    const counts=ask('TT02の165件と164件の違いは？');
    expect(counts.claims.map(c=>c.id)).toEqual(['tt02-projects','tt02']);
    expect(counts.claims[0].text).toContain('165');
    expect(counts.claims[1].text).toContain('164');
    expect(counts.claims[1].evidence[0].id).toBe('tt02-manufacture');
    expect(ask('TT02の166件と164件の違いは？').status).toBe('insufficient');
    expect(ask('TT02の166件と164件は、それぞれ何を数えたものですか？').status).toBe('insufficient');
    expect(ask('TT02で実測に成功した設計は何件ですか？').status).toBe('insufficient');
    expect(ask('TT9999の応募件数は何件ですか？').status).toBe('insufficient');
    expect(ask('TT10 の募集はいつ再開しますか？').claims[0].text).toContain('中止');
  });
  it('does not report a translation migration as a correction, including saved project subscriptions', () => {
    const rules=parseRules([{project:'tiny-tapeout',topic:''},{compareProjects:['tiny-tapeout','xiangshan']}]);
    const old = trilingualContent(data) as typeof data;
    const article=(id:string)=>languages.map(lang=>bodies[id+'/'+lang+'.md']);
    const before=advance(undefined,105,feedItems(old,'en',hash,id=>article(id).slice(0,3)),rules);
    expect(before.seen['tiny-tapeout']).toBeTruthy();
    const after=advance(before,106,feedItems(data,'ja',hash,article),rules);
    expect(after.updates).toEqual({added:[],corrected:[],withdrawn:[]});
    const revised=structuredClone(data);
    revised.news.find(n=>n.id==='tt01-on-mpw7')!.summary.ja+='（訂正）';
    const changes=advance(after,107,feedItems(revised,'zh',hash,article),rules);
    expect(changes.updates.corrected).toContain('tt01-on-mpw7');
    const genuine=structuredClone(data);
    genuine.news.find(n=>n.id==='tt01-on-mpw7')!.title.en+=' (correction)';
    expect(advance(before,106,feedItems(genuine,'ja',hash,article),rules).updates.corrected).toContain('tt01-on-mpw7');
  });
  it('accepts historical triples only in range and rejects mixed packages',()=>{
    const triple={revision:105,format:'trilingual',languages:['zh','zh-tw','en']};
    expect(datasetLanguages(triple)).toEqual(triple.languages);
    expect(()=>datasetLanguages({...triple,revision:106})).toThrow();
    expect(()=>datasetLanguages({...triple,languages})).toThrow();
    expect(()=>datasetLanguages({...triple,format:'quadrilingual'})).toThrow();
  });
  it('creates an English issue with the quoted Japanese text intact',()=>{
    const draft=correctionDraft({id:'tt02',revision:106,source:'https://example.org',suggestion:'Check the term 「応募」.',evidence:'https://example.org/2'});
    expect(draft.split('\n')[0]).toBe('Correction · tt02 · v106');
    expect(draft).toContain('Check the term 「応募」.');
    expect(draft).not.toMatch(/建议修改|訂正案|資料勘誤/);
  });
});
