import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test, expect } from 'vitest';
import { history } from '../tools/editorial/history';
import { stamps, publicFiles } from '../tools/editorial/distribution';
import { replayDataset } from '../tools/dataset/replay';
import { openDataset } from '../tools/dataset/reader';
import { fingerprint, writeDataset } from '../tools/dataset/files';
import { trace } from '../site/src/lib/trace';
import { library } from '../tools/knowledge/library';
import { createTools } from '../tools/knowledge/tools';
import { questions, limits } from './knowledge-phase6';

function replayAt(revision:number){
  const log=history('.').slice(0,revision);
  const state=replayDataset(log);
  const {edition,reports}=state;
  const {changes}=reports.at(-1)!;
  const data={...edition.data,revision,updatedAt:edition.last!.createdAt,versions:Object.fromEntries(stamps(edition,log))};
  const delta={...changes,from:revision-1,revision};
  return {state,log,data,delta};
}

test('real source correction at v43 appears once across its dependents', {timeout:60000},()=>{
  const {data,delta}=replayAt(43);
  const t=trace(data,['rvce-course-news','rvce-course','rvce-icas'],'en',delta);
  expect(t.direct).toEqual(['sources/rvce-recap']);
  expect(t.indirect).toBe(false);
  expect(t.sources.filter(s=>s.id==='rvce-recap')).toHaveLength(1);
  expect(()=>trace(data,['rvce-course'],'zh',{...delta,from:41})).toThrow('window');
  expect(()=>trace(data,['rvce-course'],'zh',{...delta,removed:['sources/rvce-recap']})).toThrow();
});

test('v74 UI-only delta, checked static index, comparison tools and independent questions', {timeout:90000},()=>{
  const {state,log,data,delta}=replayAt(74);
  const t=trace(data,['librelane-3'],'zh',delta);
  expect(t.rows[0].versions).toEqual(['LibreLane 3.0.0 · Classic']);
  expect(t.direct).toEqual([]);
  expect(t.added).toEqual([]);
  expect(t.indirect).toBe(false);
  expect(t.rows[0].batch.revision).toBeLessThan(74);
  const dir=mkdtempSync(join(tmpdir(),'material-trace-'));
  try {
    const api=join(dir,'api/v1');
    publicFiles(dir,state.edition,[],log);
    writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'));
    const root=join(api,'editions.json');
    const pin={revision:74,sha256:fingerprint(readFileSync(root)).sha256};
    const db=library(api,pin);
    const {call}=createTools(db);
    const path=join(api,'editions/74/relations.json');
    const staticIndex=JSON.parse(readFileSync(path,'utf8'));
    expect(staticIndex.cases).toHaveLength(5);
    expect(staticIndex.runs).toHaveLength(56);
    expect(staticIndex.schemaVersion).toBe(1);
    const refs=new Set(staticIndex.sources.map((s:{id:string})=>s.id));
    for (const item of staticIndex.cases) {
      const event=data.events.find(e=>e.id===item.eventId)!;
      expect(item.sources).toEqual(event.sources);
      for (const id of event.sources) expect(refs.has(id)).toBe(true);
    }
    for(const {run,dates,events} of staticIndex.runs) {
      const linked=data.events.filter(e=>e.shuttle===run.id && e.kind!=='plan');
      expect(events.map((e:{id:string})=>e.id).sort()).toEqual(linked.map(e=>e.id).sort());
      const known=new Set(run.call?[run.call.opens,run.call.deadline]:[]);
      for (const event of events) {
        expect(linked.find(e=>e.id===event.id)).toMatchObject(event);
        for (const id of event.sources) expect(refs.has(id)).toBe(true);
        known.add(event.on);
        if(event.end) known.add(event.end);
      }
      expect(dates).toEqual([...known].sort());
    }
    const classic=db.findCases(['yosys','openroad'],'en').find(c=>c.eventId==='librelane-3')!;
    expect(classic.evidence.map(s=>s.id)).toEqual(['librelane-3-post','librelane-3-blog','ll-classic-300']);
    expect(classic.edges.find(e=>e.target==='yosys')?.sources).toEqual(['ll-classic-300']);
    const tt02=db.compareRuns(['tt01','tt02'],'zh').items[1];
    const shipment=tt02.events.find(e=>e.on==='2023-10-19')!;
    expect(shipment.sources.length).toBeGreaterThan(0);
    for (const id of shipment.sources) expect(tt02.evidence.some(s=>s.id===id)).toBe(true);
    expect(call('find_cases',{targets:['yosys','openroad']})).toMatchObject({
      total:2,items:[{eventId:'librelane-3'},{eventId:'basilisk-release'}],
    });
    expect(call('find_cases',{targets:['yosys','ics55']})).toMatchObject({total:0});
    expect(call('trace_evidence',{ids:['librelane-3']})).toEqual(t);
    expect(call('compare_tapeouts',{ids:['tt01','mpw7','tt01']})).toMatchObject({measured:1,submissions:152});
    expect(call('compare_tapeouts',{ids:['ecos-55-first','tt10']})).toMatchObject({measured:0,submissions:null});
    expect(()=>call('compare_tapeouts',{ids:['tt02','tt02']})).toThrow();
    expect(()=>call('compare_tapeouts',{ids:['tt02','unknown']})).toThrow();
    expect(()=>call('trace_evidence',{ids:['unknown']})).toThrow();
    expect(()=>call('find_cases',{revision:73,targets:['yosys']})).toThrow();
    expect(questions).toHaveLength(14);
    expect(limits).toHaveLength(6);
    for(const lang of ['zh','en'] as const){
      const ask=(question:string)=>call('ask',{lang,question}) as {
        status:string;candidates:string[];claims:{id:string;text:string;revision:number;evidence:{id:string;url:string}[]}[]
      };
      for(const item of questions) {
        const q=item[lang], result=ask(q);
        expect(result.status,q).toBe(item.status);
        expect(result.claims,q).toHaveLength(item.expected.length);
        for(const [id,value,source] of item.expected){
          expect(result.candidates.slice(0,3),q).toContain(id);
          const c=result.claims.find(c=>c.id===id)!;
          expect(c.revision,q).toBe(74);
          expect(c.text,q).toContain(value);
          expect(c.evidence.map(e=>e.id),q).toContain(source);
          for(const s of c.evidence)expect(db.evidence(id,lang),q).toContainEqual(s);
        }
      }
      for(const item of limits) expect(ask(item[lang]),item[lang]).toMatchObject({status:'insufficient'});
    }
    for(const bad of ['Which cases implement Yosys?','Which designs use Yosys and unknown?',
      'Which cases use Yosys and implement OpenROAD?','哪些案例使用 Magic 和 ICS55？',
      'Compare submissions for TT01 and TT02 and run','Compare the processes of run and TT01 and TT02',
      'Compare submissions for TT01 and TT10','Compare submissions for TT01 and TT01',
      'TT02 与 TT03 的实测结果相同吗？','RISC-V 技术报告 2014-999 何时发布？'])
      expect(call('ask',{question:bad}),bad).toMatchObject({status:'insufficient'});
    expect(call('ask',{question:'RISC-V 技术报告 2014-146 何时发布？'})).toMatchObject({
      status:'answered',claims:[{id:'rv-free-isa',text:expect.stringContaining('2014-08-06')}],
    });
    writeFileSync(path,'{}');
    expect(()=>openDataset(api,74).relationshipIndex()).toThrow('Integrity mismatch');
    writeFileSync(root,'{}');
    expect(()=>call('find_cases',{targets:['yosys']})).toThrow('changed');
    expect(()=>call('compare_tapeouts',{ids:['tt02','tt01']})).toThrow('changed');
    expect(()=>call('trace_evidence',{ids:['tt01']})).toThrow('changed');
  } finally { rmSync(dir,{recursive:true,force:true}) }
});
