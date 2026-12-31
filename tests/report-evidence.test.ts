import {expect,test} from 'vitest';
import {loadArchive,validateArchive} from '../tools/archive';
import {archiveSchema,languages} from '../schemas/archive';
import {batches,prepare,read,revisions} from '../tools/editorial/batch';
import {approvedIssues,evidencePin,parseIssues,stats} from '../site/src/lib/insights';
import {feedItems} from '../site/src/lib/follows';

const data=loadArchive();
const text=read('data/insights.yaml');
const picks=approvedIssues(data,text).filter(i=>i.selection);

test('each of the twelve report edges is reviewed in the scope of one event and one source',()=>{
  const pairs=data.events.map(e=>[e.id,data.news.filter(n=>n.events.includes(e.id))] as const).filter(([,r])=>r.length>1);
  expect(pairs.map(([id])=>id).sort()).toEqual(['basilisk-release','efabless-closure','librelane-announcement','openlane2-preview','sg13-pll-submitted','tt-usa-2024']);
  for(const [event,reports] of pairs){
    expect(reports).toHaveLength(2);
    for(const report of reports){
      const edge=report.coverage!.find(c=>c.event===event)!;
      expect(data.sources.find(s=>s.id===report.source)?.verification).toBe('checked');
      for(const lang of languages){
        expect(edge.claim[lang]).toBeTruthy();
        expect(edge.limit[lang]).toBeTruthy();
      }
    }
  }
  const links=data.news.flatMap(n=>n.coverage??[]);
  expect(links).toHaveLength(12);
  const lib=data.news.find(r=>r.id==='librelane-news')!;
  expect(lib.coverage!.map(c=>c.role)).toEqual(['retrospective','announcement']);
  for(const coverage of [[...lib.coverage!,lib.coverage![0]],[{...lib.coverage![0],event:'tt01-closes'}]]){
    expect(()=>validateArchive({...data,news:[{...lib,coverage}]})).toThrow(/coverage/);
  }
  expect(()=>validateArchive({...data,sources:data.sources.map(s=>s.id===lib.source?{...s,verification:'pending'}:s)})).toThrow();
  const incomplete=structuredClone(lib);
  Reflect.deleteProperty(incomplete.coverage![0].limit,'ja');
  expect(archiveSchema.shape.news.element.safeParse(incomplete).success).toBe(false);
});

test('a translated qualification changes only that language and changes the report notification',()=>{
  const batch=batches('.').find(row=>row.name==='flows-silicon')!;
  const packet=prepare('.',batch);
  const before=revisions(packet);
  const report=packet.data.news.find(n=>n.id==='librelane-news')!;
  const get=()=>feedItems(packet.data,'ja',x=>JSON.stringify(x)).find(r=>r.id===report.id)!.hash;
  const prior=get();
  report.coverage![0].limit.ja+='。';
  const after=revisions(packet);
  expect(after.ja).not.toEqual(before.ja);
  expect({...after,ja:before.ja}).toEqual(before);
  expect(get()).not.toEqual(prior);
  report.coverage![0].role='press';
  expect(revisions(packet).facts).not.toEqual(before.facts);
},30000);

test('new evidence preserves the reported dates and does not create duplicate reports or metrics',()=>{
  const expected:Record<string,[string,string]>={
    'yanqihu-tapeout':['2021-07','p12-yanqihu-design'],'yanqihu-return':['2022-01','p12-yanqihu-design'],
    'ecos-first-results':['2026-09-22','p12-ecos-board'],'ieda-paper':['2023-08-03','p12-ieda-ipl'],
    'tt01-closes':['2022-09-01','p12-tt01-dates'],'openroad-darpa':['2018-07','p12-eri-selection'],
    'tt-wafer-test':['2026-04-30','p12-vga-listed'],
  };
  for(const [id,[date,reference]] of Object.entries(expected)){
    const event=data.events.find(e=>e.id===id)!;
    expect(event.on).toBe(date);
    expect(event.sources).toContain(reference);
    expect(data.news.filter(r=>r.events.includes(id))).toHaveLength(1);
  }
  expect(data.events.find(e=>e.id==='openroad-darpa')!.sources).toContain('p12-eri-poster');
  expect(data.sources.filter(s=>s.id.startsWith('p12-'))).toHaveLength(7);
  expect(data.metrics.reduce((n,r)=>n+r.value,0)).toBe(5568);
});

test('selected stories count once and the signed period survives only with all its evidence',()=>{
  expect(parseIssues(text)).toHaveLength(6);
  expect(picks.map(i=>[i.period,stats(data,i).news,stats(data,i).selected])).toEqual([['day',5,2],['week',13,2],['month',3,2]]);
  expect(()=>parseIssues(JSON.stringify([{...picks[0],period:'year'}]))).toThrow();
  const issue=picks[2];
  expect(issue.sections).toHaveLength(3);
  const background={...issue,sections:issue.sections.filter(s=>s.event==='openlane2-preview')};
  expect(evidencePin(data,background)).toBeTruthy();
  expect(evidencePin(data,{...background,until:'2025-07-16'})).toBeNull();
  expect(evidencePin(data,{...picks[0],until:'2026-12-21'})).toBeNull();
  const withdrawn=structuredClone(data);
  withdrawn.news=withdrawn.news.filter(n=>n.id!=='librelane-news');
  expect(approvedIssues(withdrawn,text).map(i=>i.id)).toEqual(parseIssues(text).filter(i=>i.id!==issue.id).map(i=>i.id));
  expect(approvedIssues(data,text)).toHaveLength(6);
  const corrected=structuredClone(data);
  corrected.news.find(n=>n.id==='librelane-news')!.coverage![0].limit.en+=' Revised.';
  expect(approvedIssues(corrected,text)).toHaveLength(5);
});
