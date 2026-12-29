import {expect,it} from 'vitest';
import {loadArchive,validateArchive} from '../tools/archive';
import {designIndex} from '../site/src/lib/designs';
import {tapeoutIndex,tapeoutSummary} from '../tools/tapeouts';
import {history,replay,issue} from '../tools/editorial/history';
import {batches,prepare,revisions,read} from '../tools/editorial/batch';
import {translation} from '../tools/editorial/translation';
import {parse} from 'yaml';
import {fixture} from './editorial-fixture';
import {projectRows} from '../site/src/lib/project-index';
import {catalog,keyOf} from '../tools/dataset/contract';

const data=loadArchive();
const tiny='tinyqv-gf02';
const entry=(a:typeof data,id=tiny)=>a.events.find(e=>e.id===id)!;
const sample=entry(data).designLinks![0];

it('rejects invalid instances, unsupported claims and contradictory identity',()=>{
  for(const patch of [
    {run:'mpw7'},{run:'not-a-run'},{project:'yosys'},{project:'sky130'},
    {stage:'planned'},{role:'intent'},{run:'tt10'},{run:'ttihp27a',stage:'returned'},
    {sources:['tt01-report']},{sources:['tinyqv-layout','tinyqv-layout']},
    {id:'tinyqv'},{entry:39},{entry:' 039'},{revision:'05c3ee5be9'},
    {note:{en:'No translations'}},
  ]){
    const input=structuredClone(data);
    Object.assign(entry(input).designLinks![0],patch);
    expect(()=>validateArchive(input),JSON.stringify(patch)).toThrow(/designLinks/);
  }
  for(const patch of [{},{id:'another',entry:'39'}]){
    const input=structuredClone(data);
    entry(input).designLinks!.push({...sample,...patch});
    expect(()=>validateArchive(input)).toThrow(/duplicate design|conflicting design entry/);
  }
  const input=structuredClone(data);
  input.events.push({...entry(input),id:'different-run',designLinks:[{...sample,run:'tt06'}]});
  expect(()=>validateArchive(input)).toThrow(/conflicting design identity/);
},30000);

it('groups repeated observations without merging stages, scopes or unrelated runs',()=>{
  const input=structuredClone(data);
  input.events.push({...entry(input),id:'later-observation',on:'2026-01',designLinks:[{...sample,stage:'returned'}]});
  const idx=designIndex(validateArchive(input));
  const item=idx.forProject('tinyqv').find(r=>r.id===sample.id)!;
  expect(item.claims.map(c=>c.link.stage)).toEqual(['listed','returned']);
  expect(idx.forEvent(tiny)[0].claims).toHaveLength(1);
  expect(idx.forRun('ttgf0p2').filter(r=>r.id===item.id)).toHaveLength(1);
  input.sources.find(s=>s.id==='tinyqv-039-pin')!.verification='pending';
  expect(designIndex(input).forEvent(tiny)).toEqual([]);
});

it('keeps old calendar links, metrics, geography and the frozen archive intact',{timeout:45000},()=>{
  const log=history('.').slice(0,103);
  const baseline=replay(log.slice(0,102));
  const current=replay(log);
  expect(current.last?.sequence).toBe(103);
  const data=current.data;
  const withdrawal=issue(current.last,{kind:'withdraw',target:'tinyqv-039-pin',editor:'fixture',reason:'withdraw design evidence'});
  const without=designIndex(replay([...log,withdrawal]).data);
  expect(without.forProject('tinyqv')).toEqual([]);
  expect(without.forRun('ttgf0p2').some(r=>r.project.id==='tinyqv')).toBe(false);
  expect(designIndex(baseline.data).rows).toHaveLength(0);
  const calendar=(a:typeof data)=>tapeoutIndex(a).map(r=>[r.run.id,r.dates]).sort(([a],[b])=>String(a).localeCompare(String(b)));
  expect(calendar(data)).toEqual(calendar(baseline.data));
  expect(tapeoutSummary(tapeoutIndex(data))).toEqual(tapeoutSummary(tapeoutIndex(baseline.data)));
  expect(tapeoutSummary(tapeoutIndex(data)).submissions).toBe(5568);
  const sorted=(a:{id:string}[])=>[...a].sort((x,y)=>x.id.localeCompare(y.id));
  for(const key of ['metrics','tapeouts','geography','entities','news'] as const)
    expect(sorted(data[key])).toEqual(sorted(baseline.data[key]));
  const original=baseline.data.events.map(({sources,...e})=>e);
  expect(sorted(data.events.map(({sources,designLinks,...e})=>e))).toEqual(sorted(original));
  expect(projectRows(data).find(p=>p.id==='tinyqv')!.runs).toEqual([]);
  const db=catalog({...baseline,data});
  const refs=db.get(keyOf('events',tiny))!.references;
  expect(refs).toContain('tapeouts/ttgf0p2');
  expect(refs).toContain('sources/tinyqv-039-pin');
  expect(refs).toEqual([...new Set(refs)]);
  const idx=designIndex(data);
  expect(idx.rows).toHaveLength(19);
  expect(new Set(idx.rows.map(x=>x.project.id))).toEqual(new Set(["tinyqv","mini-mosbius","uoft-asic","iitd-neuro","vco-analog-agent","aion","tt-sdr","retrosoc","ysyx","ecos-factory-ip"]));
  expect(new Set(idx.rows.map(x=>x.run.id)).size).toBe(11);
  expect(idx.rows.filter(x=>x.revision)).toHaveLength(13);
  expect(idx.forRun('tt10').map(r=>r.claims[0].link.stage)).toEqual(['planned']);
  expect(idx.forEvent('tt-sdr-demo').map(r=>r.run.id).sort()).toEqual(['tt06','tt07']);
  expect(idx.forProject('uoft-asic').filter(x=>x.claims.some(c=>c.link.stage==='returned')).map(x=>x.entry)).toEqual(['642']);
  expect(idx.forRun('ecos-55-first').map(r=>r.entry).sort()).toEqual(['Ana1','SoC1','SoC2','SoC3','SoC6']);
});

it('binds translated names and scope to the design ID and keeps the shared facts separate',()=>{
  const batch=batches('.').find(b=>b.records.includes(tiny))!;
  const packet=prepare('.',batch),before=revisions(packet);
  const link=entry(packet.data).designLinks![0];
  link.note['zh-tw']+='（修訂）';
  const after=revisions(packet);
  expect(after['zh-tw']).not.toBe(before['zh-tw']);
  expect({...after,'zh-tw':before['zh-tw']}).toEqual(before);
  link.stage='submitted';
  expect(revisions(packet).facts).not.toBe(before.facts);
  const f=fixture();
  try{
    const t=parse(read(translation(f.root,tiny,'en')));
    expect(t.target['design.'+sample.id+'.note']).toBe(sample.note.en);
    expect(t.target['design.'+sample.id+'.name']).toBe(sample.name.en);
  }finally{f.cleanup()}
},30000);
