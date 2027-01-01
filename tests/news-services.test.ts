import {test,expect,vi} from 'vitest';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {languages} from '../schemas/archive';
import {history,issue} from '../tools/editorial/history';
import {profileCopy,insightCopy} from '../tools/editorial/batch';
import {publicFiles} from '../tools/editorial/distribution';
import {replayDataset} from '../tools/dataset/replay';
import {fingerprint,writeDataset} from '../tools/dataset/files';
import {openDataset} from '../tools/dataset/reader';
import {library} from '../tools/knowledge/library';
import {createTools} from '../tools/knowledge/tools';
import {readEdition} from '../site/src/lib/read-edition';
import {buildEngine} from '../site/src/lib/knowledge/session';
import {approvedIssues,parseIssues} from '../site/src/lib/insights';
import {followUps,newsWindow} from '../site/src/lib/report-index';
import {blitBrief} from '../tools/dataset/blit';
import {correctionDraft,parseCorrection,triage} from '../site/src/lib/correction';

const cases=[
  ['2026-12-22 有哪些报道？','2026-12-22 有哪些報導？','News on 2026-12-22','2026-12-22のニュース','answered',5],
  ['截至 2026-12-24 的七天新闻','截至 2026-12-24 的七天新聞','News for 7 days through 2026-12-24','直近7日間のニュース 2026-12-24','answered',13],
  ['2026年12月有哪些新闻？','2026年12月有哪些新聞？','News in 2026-12','2026年12月のニュース','answered',25],
  ['最近七天有哪些报道？','最近七天有哪些報導？','Latest 7 days of news','最新記事までの7日間のニュース','answered',13],
  ['报道查询 day 2022-09-01 event','報導查詢 day 2022-09-01 event','Reports day 2022-09-01 event','記事検索 day 2022-09-01 event','answered',1],
  ['报道查询 week 2026-12-31','報導查詢 week 2026-12-31','Reports week 2026-12-31','記事検索 week 2026-12-31','qualified',0],
  ['对读报道 librelane-announcement','比對報導 librelane-announcement','Compare reports librelane-announcement','記事比較 librelane-announcement','qualified',2],
  ['对读报道 sg13-pll-submitted','比對報導 sg13-pll-submitted','Compare reports sg13-pll-submitted','記事比較 sg13-pll-submitted','qualified',2],
  ['对读报道 efabless-closure','比對報導 efabless-closure','Compare reports efabless-closure','記事比較 efabless-closure','qualified',2],
  ['对读报道 tt01-closes','比對報導 tt01-closes','Compare reports tt01-closes','記事比較 tt01-closes','insufficient',0],
  ['对读报道 missing-event','比對報導 missing-event','Compare reports missing-event','記事比較 missing-event','insufficient',0],
  ['报道查询 day 2026-02-29','報導查詢 day 2026-02-29','Reports day 2026-02-29','記事検索 day 2026-02-29','insufficient',0],
  ['报道查询 month 2026-13-01','報導查詢 month 2026-13-01','Reports month 2026-13-01','記事検索 month 2026-13-01','insufficient',0],
] as const;

test('report correction scope is checked per story and per cited original',()=>{
  const base={id:'librelane-news',revision:116,source:'https://example.org/article',
    evidence:'https://example.org/evidence',suggestion:'Check this date.'};
  const events=['openlane2-preview','librelane-announcement'];
  const input={...base,reportEvent:events[0]};
  const seen=new Set<string>();
  expect(correctionDraft(parseCorrection(input))).toContain('Event covered by this report\nopenlane2-preview');
  expect(()=>parseCorrection({...input,design:'test'})).toThrow();
  for(const edit of [{reportEvent:'unknown'},{source:'https://example.org/wrong'},{revision:115}])
    expect(triage({...input,...edit},116,[base.source],seen,[],events)).toBe('return-for-revision');
  expect(triage(input,116,[base.source],seen,[],events)).toBe('needs-editor');
  expect(triage(input,116,[base.source],seen,[],events)).toBe('duplicate');
  expect(triage({...input,reportEvent:events[1]},116,[base.source],seen,[],events)).toBe('needs-editor');
});

test('edition 116 windows, feeds, offline brief, MCP and four-language answers agree',{timeout:120000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-news-'));
  try{
    const log=history('.').slice(0,116);
    expect(log).toHaveLength(116);
    const state=replayDataset(log);
    const data=state.edition.data;
    // Restore the original v116 evidence pin for this historical replay.
    // Later editions add program details while the July article text remains unchanged.
    const historical = parseIssues(insightCopy('.')!);
    historical.find(i=>i.id==='from-pdk-to-silicon')!.pin='3565aaf66c74dff8c2500659f19833f4bc136275194cdfb711682f4f719a4e4c';
    historical.find(i=>i.id==='open-flows-july')!.pin='e85048b1c09076e6803b2f42cb1b1b1ed7bccda396a50f25a8acbff21c864917';
    const copy=JSON.stringify(historical);
    const issues=approvedIssues(data,copy);
    publicFiles(dir,state.edition,[],log,issues);
    const api=join(dir,'api/v1');
    const file=(p:string)=>readFileSync(join(api,p));
    writeDataset(api,state,log,'/material',file('archive.json').toString(),profileCopy('.'),issues);
    const pin={revision:116,sha256:fingerprint(file('editions.json')).sha256};
    const reader=openDataset(api,116);
    const index=reader.newsIndex()!;
    expect(index.issues).toEqual(issues);
    expect(index.byPublication.undated).toHaveLength(2);
    expect(index.byStart['2024-02']).toContain('openlane2-preview');
    expect(followUps(index).length).toBe(6);
    const {call}=createTools(library(api,pin));
    for(const [period,until,totals] of [
      ['day','2026-12-22',[5,5,9]],['week','2026-12-24',[13,14,22]],
      ['month','2026-12-31',[25,29,67]],['week','2026-12-31',[0,0,0]],
    ] as const){
      const result=newsWindow(index,period,until);
      expect(Object.values(result.counts)).toEqual(totals);
      const answer=call('news_window',{period,until});
      expect(answer.counts).toEqual(result.counts);
      expect(answer.reports).toMatchObject(result.reports);
    }
    expect(()=>call('news_window',{period:'week',until:'2026-02-29'})).toThrow();
    expect(()=>call('news_window',{period:'month',until:'2026-12-31',revision:115})).toThrow();
    expect(()=>call('compare_reports',{event:'missing'})).toThrow();
    expect(call('list_insights',{period:'day'}).items).toHaveLength(1);
    for(const [i,lang] of languages.entries()){
      const feed=(suffix:string)=>readFileSync(join(dir,lang,suffix),'utf8');
      const picks=JSON.parse(feed('feeds/insights/feed.json')).items;
      expect(new Set(picks.map((item:{id:string})=>item.id)).size).toBe(issues.length);
      expect(JSON.parse(feed('feed.json')).items).toHaveLength(data.news.length);
      expect(feed('feed.json')).not.toContain('/insights/');
      for(const x of issues){
        const path='/'+lang+'/insights/'+x.id+'/';
        for(const ext of ['feed.xml','atom.xml','feed.json'])expect(feed('feeds/insights/'+ext)).toContain(path);
      }
      const brief=blitBrief(reader.snapshot(),issues.find(s=>s.id==='open-flows-july')!,lang);
      expect(brief).toContain('v116');
      expect(brief).toContain('https://fossi.foundation/blog/');
      expect(brief).toContain('openlane2-preview');
      let bytes=0;
      vi.stubGlobal('fetch',async(url:string)=>{
        const value=file(url.split('/api/v1/')[1]);
        bytes+=value.length;
        return new Response(value);
      });
      const engine=buildEngine(await readEdition(116,new AbortController().signal,undefined,lang));
      expect(bytes).toBeLessThanOrEqual(1500000);
      for(const [date,match,other] of [
        ['2026-11-24','lisbon-workshop','porto-workshop'],
        ['2026-11-26','porto-workshop','lisbon-workshop'],
      ]){
        const query='Reports day '+date+' event';
        const response=engine.ask(query,lang);
        const hit=response.claims.find(c=>c.id==='portugal-news')!;
        const event=data.events.find(e=>e.id===match)!;
        expect(response.reportEvents?.[hit.id]).toEqual([match]);
        expect(hit.text).toBe(date+' · '+event.title[lang]);
        expect(hit.text).not.toContain(data.events.find(e=>e.id===other)!.title[lang]);
        expect(hit.evidence.map(r=>r.id)).toEqual([...new Set(['portugal-tt',...event.sources])]);
        expect(hit.correction).toContain('?reportEvent='+match);
        expect(call('ask',{question:query,lang}).claims).toContainEqual({
          id:hit.id,revision:116,text:hit.text,evidence:hit.evidence,
        });
      }
      const scoped=engine.ask('Reports day 2025-07-17 event',lang);
      const link=scoped.claims.find(r=>r.id==='librelane-news')!;
      expect(link.compareEvents?.map(e=>e.id)).toEqual(['librelane-announcement']);
      expect(link.correction).toContain('?reportEvent=librelane-announcement');
      for(const row of cases){
        const question=String(row[i]);
        const answer=engine.ask(question,lang);
        const result=call('ask',{lang,question});
        expect(answer.status,question).toBe(row[4]);
        expect(answer.total??0,question).toBe(row[5]);
        expect(answer.reportIds).toEqual(result.reportIds);
        expect(answer.note).toEqual(result.note);
        expect(answer.claims.map(({id,text,evidence,revision})=>({id,text,evidence,revision}))).toEqual(result.claims);
        for(const claim of answer.claims){
          expect(claim.correction).toContain('/news/'+claim.id+'/');
          expect(claim.evidence[0].id).toEqual(data.news.find(n=>n.id===claim.id)!.source);
        }
        if(answer.comparisonEvent){
          const other=call('compare_reports',{event:answer.comparisonEvent,lang});
          expect(other.items).toMatchObject(answer.claims.map(c=>({id:c.id,evidence:c.evidence})));
          for(const c of answer.claims)expect(c.correction).toContain('?reportEvent='+answer.comparisonEvent);
        }
      }
    }
    const older=log.slice(0,115);
    const before=replayDataset(older);
    const oldDir=join(dir,'old');
    publicFiles(oldDir,before.edition,[],older);
    const oldItems=JSON.parse(readFileSync(join(oldDir,'en/feed.json'),'utf8')).items;
    const newItems=JSON.parse(readFileSync(join(dir,'en/feed.json'),'utf8')).items;
    expect(newItems).toEqual(oldItems);
    const withdrawn=[...log,issue(log.at(-1),{kind:'withdraw',target:'tt10-post',editor:'Test',reason:'Isolated sample'})];
    const after=replayDataset(withdrawn).edition;
    const retained=approvedIssues(after.data,copy);
    const tmp=join(dir,'withdrawn');
    publicFiles(tmp,after,[],withdrawn,retained);
    const restored=JSON.parse(readFileSync(join(tmp,'en/feeds/insights/feed.json'),'utf8')).items;
    expect(restored).toEqual(JSON.parse(readFileSync(join(dir,'en/feeds/insights/feed.json'),'utf8')).items);
    for(const lang of languages){
      const items=(root:string)=>readFileSync(join(root,lang,'feeds/insights/feed.xml'),'utf8').match(/<item>[\s\S]*?<\/item>/g);
      const original=items(dir)!;
      expect(original).toHaveLength(issues.length);
      for(const item of original)expect(item).toContain('<dc:date>'+log[115].createdAt+'</dc:date>');
      expect(items(tmp)).toEqual(original);
    }
    const draft=structuredClone(issues[0]);
    draft.pin='0'.repeat(64);
    expect(()=>blitBrief(reader.snapshot(),draft,'en')).toThrow();
    writeFileSync(join(api,'editions/116/news-index.json'),'{}');
    expect(()=>library(api,pin)).toThrow(/Integrity/);
  }finally{vi.unstubAllGlobals();rmSync(dir,{recursive:true,force:true})}
});
