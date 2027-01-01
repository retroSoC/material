import {it,expect} from 'vitest';
import {languages} from '../schemas/archive';
import {loadArchive,validateArchive} from '../tools/archive';
import {history,replay} from '../tools/editorial/history';
import {frozenBaseline,inventory,compareInventory} from '../tools/design-audit';
import {tapeoutIndex,tapeoutSummary} from '../tools/tapeouts';
import {designIndex} from '../site/src/lib/designs';

const baseline=frozenBaseline();
const {B,C}=baseline.candidates;
const data=loadArchive();
const refs=new Map(data.sources.map(s=>[s.id,s]));
const rows=new Map(data.entities.map(p=>[p.id,p]));
const runs=new Map(data.tapeouts.map(t=>[t.id,t]));

it('binds all 21 follow-up reviews to the specific sources and three locales',()=>{
  for(const id of [...B,...C]){
    const project=rows.get(id)!;
    const review=project.projectReview!;
    expect(review.runSources?.length,id).toBeGreaterThan(0);
    for(const source of review.runSources!){
      expect(project.sources,id).toContain(source);
      expect(refs.get(source)?.verification,id).toBe('checked');
    }
    for(const lang of languages)expect(review.locator[lang].trim(),id).not.toBe('');
  }
  const copy=structuredClone(data);
  const project=copy.entities.find(p=>p.id==='opentitan')!;
  project.projectReview!.runSources=['tt01-report'];
  expect(()=>validateArchive(copy)).toThrow(/missing project evidence/);
  project.projectReview!.runSources=[project.sources[0],project.sources[0]];
  expect(()=>validateArchive(copy)).toThrow(/duplicate reference/);
});

it('keeps the A cohort, project-level stages, dates and quantities independent of design supplements',{timeout:45000},()=>{
  const log=history('.');
  const before=replay(log.slice(0,103)).data;
  // Check the Phase 11 evidence expansion against the two signed editions.
  // English revisions and the Japanese migration preserve every other field, including both Chinese texts.
  const expanded=replay(log.slice(0,104)).data;
  const expandedRuns=new Map(expanded.tapeouts.map(t=>[t.id,t]));
  const facts=(value:unknown)=>JSON.parse(JSON.stringify(value,function(key,entry){
    return (key==='en' || key==='ja') && Object.hasOwn(this,'zh') && Object.hasOwn(this,'zh-tw') ? undefined : entry;
  }));
  const current=designIndex(data);
  for(const row of designIndex(expanded).rows){
    const links=current.rows.find(r=>r.id===row.id)!.claims.map(c=>c.link);
    for(const claim of row.claims)expect(facts(links)).toContainEqual(facts(claim.link));
    for(const link of links){
      expect(link.name.en.trim()).not.toBe('');
      expect(link.note.en.trim()).not.toBe('');
      expect(link.name.ja.trim()).not.toBe('');
      expect(link.note.ja.trim()).not.toBe('');
    }
  }
  for(const run of expanded.tapeouts)expect(facts(runs.get(run.id)),run.id).toEqual(facts(run));
  const old=designIndex(before);
  const historical=designIndex(expanded);
  for(const row of old.rows){
    const found=historical.rows.find(r=>r.id===row.id)!;
    for(const claim of row.claims)expect(found.claims.map(c=>c.link)).toContainEqual(claim.link);
  }
  for(const project of before.entities){
    expect(rows.get(project.id)?.disclosure,project.id).toEqual(project.disclosure);
  }
  const currentEvents=new Map(data.events.map(e=>[e.id,e]));
  expect(data.events).toHaveLength(before.events.length+2);
  expect(currentEvents.get('fsic-2019')).toMatchObject({entity:'fsic',on:'2019-03-14',end:'2019-03-16'});
  expect(currentEvents.get('fsic-2024')).toMatchObject({entity:'fsic',on:'2024-06-19',end:'2024-06-21'});
  for(const {id,shuttle,on,end,entity} of before.events){
    const event=currentEvents.get(id)!;
    expect([entity,shuttle,on,end],id).toEqual([event.entity,event.shuttle,event.on,event.end]);
  }
  for(const run of before.tapeouts){
    const currentRun=expandedRuns.get(run.id)!;
    if(!baseline.inventory.missingProcessSource.includes(run.id))expect(currentRun).toEqual(run);
    else {
      const {processSource,...rest}=currentRun;
      expect(rest).toEqual(run);
      expect(run.sources).toContain(processSource);
    }
  }
  expect(data.metrics).toHaveLength(31);
  for(const metric of before.metrics)expect(data.metrics).toContainEqual(metric);
  expect(tapeoutSummary(tapeoutIndex(data)).submissions).toBe(5568);
  const report=inventory(data,104);
  const changes=compareInventory(report);
  const reviewed=report.projects.filter(p=>p.runEvidence).map(p=>p.id);
  expect(reviewed).toEqual([...B,...C].sort());
  for(const id of reviewed)expect(changes.projects.modified).toContain(id);
  expect(changes.addedProcessEvidence).toEqual(baseline.inventory.missingProcessSource);
});

it('uses the cited run directory and keeps cancelled TT10 and host shuttles outside process coverage',()=>{
  const known=data.tapeouts.filter(t=>t.processSource);
  expect(known).toHaveLength(33);
  for(const run of known){
    expect(refs.get(run.processSource!)?.verification,run.id).toBe('checked');
    expect(run.status).not.toBe('host');
    if(!baseline.inventory.missingProcessSource.includes(run.id))continue;
    expect(refs.get(run.processSource!)?.url).toBe(run.id==='tt01'
      ?'https://tinytapeout.com/news/tt01-launch/':'https://tinytapeout.com/chips/'+run.id+'/');
  }
  for(const id of ['ttgf0p2','ttgf0p3'])expect(runs.get(id)?.process).toBe('GF180MCU D');
  expect(runs.get('ttihp27a')?.process).toBe('IHP SG13CMOS5L');
  expect(runs.get('ttihp26b')?.process).toBe('IHP SG13G2');
  expect(runs.get('tt10')?.process).toBeUndefined();
  expect(runs.get('tt10')?.processSource).toBeUndefined();
});

it('keeps each observation with its own revision, event and test scope',()=>{
  const index=designIndex(data);
  const find=(run:string,entry:string)=>index.forRun(run).find(r=>r.entry===entry)!;
  const ki=find('tt06','910');
  expect(ki.project.id).toBe('kianv');
  expect(ki.revision).toMatch(/^70facbbd14/);
  expect(ki.revision).not.toEqual(ki.project.disclosure?.repository?.revision);
  expect(ki.claims.map(c=>[c.event.id,c.link.stage])).toEqual([
    ['kianv-boot-demo','tested'],['kianv-dual-boot','listed'],
  ]);
  expect(find('tt05','654').claims.map(c=>c.link.stage)).toEqual(['listed']);
  const iq=find('ttsky25b','494');
  expect(iq.project.id).toBe('jku-gallery-project');
  expect(iq.revision).toMatch(/^16d90b3e10/);
  expect(iq.claims[0].link.role).toBe('component');
  const a1=find('tt03','44');
  expect(a1.project.id).toBe('chip-chat');
  expect(a1.claims[0].link.stage).toBe('submitted');
  expect(a1.revision).toBeUndefined();
  expect(a1.project.disclosure?.version).toContain('C1');
  expect(index.forProject('chip-chat').some(d=>d.entry==='72')).toBe(false);
  expect(index.forProject('opentitan')).toEqual([]);
  expect(index.forProject('xiangshan')).toEqual([]);
  expect(index.forProject('tiny-platform').every(r=>r.claims.every(c=>c.link.role!=='design'))).toBe(true);
  expect(data.events.find(e=>e.id==='yanqihu-tapeout')?.on).toBe('2021-07');
  expect(data.events.find(e=>e.id==='yanqihu-return')?.on).toBe('2022-01');
  expect(data.events.find(e=>e.id==='opentitan-tapeout')?.on).toBe('2023');
});
