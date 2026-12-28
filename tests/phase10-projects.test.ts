import {test,expect} from 'vitest';
import {languages,layers} from '../schemas/archive';
import {history,replay} from '../tools/editorial/history';
import {prepare,batches,revisions,profileCopy} from '../tools/editorial/batch';
import {validateArchive} from '../tools/archive';
import {archive,profiles} from '../site/src/lib/catalog';
import {profilesFor} from '../site/src/lib/profiles';
import {landscape,inLandscape} from '../site/src/lib/landscape';
import {matches} from '../site/src/lib/browse';
import {listing} from '../site/src/lib/records';
import {statistics} from '../site/src/lib/statistics';
import {accessOptions,purposeNames,retainProjectFilters} from '../site/src/lib/project-facts';
import baseline from './phase10-v99.json';

test('replay the v99 inventory by stable ID, independently of later project edits',{timeout:30000},()=>{
  const data=replay(history('.').slice(0,baseline.revision)).data;
  const projects=data.entities.filter(e=>e.kind==='project');
  expect(Object.fromEntries(projects.map(e=>[e.id,{
    version:e.disclosure?.version??null,stage:e.disclosure?.silicon?.stage??null,
    layers:e.disclosure?.layers.map(l=>[l.layer,l.access,l.source].join('/'))??[],
  }]))).toEqual(baseline.projects);
  expect(Object.fromEntries(data.tapeouts.map(t=>[t.id,{
    status:t.status,parent:t.parent??null,
    progress:t.progress?.map(p=>[p.stage,p.asOf,p.source].join('/'))??[],
  }]))).toEqual(baseline.runs);
  const linked=new Set(data.events.flatMap(e=>[e.entity,...e.related??[]]));
  expect(data.entities.filter(e=>!linked.has(e.id)).map(e=>e.id).sort()).toEqual(baseline.noEvent);
  const roles=new Map(Object.entries(baseline.roles));
  const groups=[0,0,0,0];
  for(const e of projects)groups[(roles.has(e.id)?0:2)+(e.disclosure?.layers.length?0:1)]++;
  expect(groups).toEqual([45,9,17,43]);
  const directory=landscape(data,roles);
  for(const [access,count] of [['',16],['open',14],['partial',2]] as const){
    const expected=Object.entries(baseline.projects).filter(([,e])=>e.layers.some(s=>
      s.startsWith('rtl/'+(access?access+'/':'')))).map(([id])=>id).sort();
    expect(expected).toHaveLength(count);
    const query=new URLSearchParams({layer:'rtl',access});
    expect(directory.filter(e=>inLandscape(e.meta,query)).map(e=>e.project.id).sort()).toEqual(expected);
  }
  expect(statistics(data).coverage).toMatchObject({disclosure:63,withLayers:62,withOpen:58,silicon:16,validated:3});
  expect(data.tapeouts.find(t=>t.id==='tt10')?.progress?.map(p=>p.stage)).toEqual(['planned','cancelled']);
});

test('project purpose, applicability and same-layer status agree across all three directories',()=>{
  const directory=landscape(archive,profiles.byEntity);
  const counts=statistics(archive);
  for(const lang of languages){
    const rows=listing('wiki',lang);
    const compare=(filters:Record<string,string>)=>{
      const query=new URLSearchParams(filters);
      const ids=directory.filter(e=>inLandscape(e.meta,query)).map(e=>e.project.id).sort();
      expect(rows.filter(e=>matches(e.meta,query)).map(e=>e.id).sort()).toEqual(ids);
      return ids;
    };
    for(const purpose of Object.keys(purposeNames))compare({purpose});
    for(const layer of [...layers,'unknown']){
      for(const access of Object.keys(accessOptions)){
        const ids=compare({layer,access});
        const row=counts.byLayer.find(r=>r.key===layer);
        if(row && (access==='unknown'||access==='na'||access==='open'))expect(ids).toHaveLength(row[access]);
      }
    }
    expect(compare({purpose:'course',layer:'rtl',access:'na'})).toContain('design-your-chip');
    expect(compare({layer:'rtl',access:'unknown'})).not.toContain('fsic');
    expect(compare({layer:'rtl',access:'partial'})).toContain('tropic01');
    expect(compare({layer:'rtl',access:'open',role:'soc,ip'})).toContain('opentitan');
    expect(compare({purpose:'batch'})).not.toContain('tiny-platform');
  }
  for(const bad of ['layer=rtl&layer=pdk','purpose=constructor','access=public']){
    const params=new URLSearchParams();
    retainProjectFilters(new URLSearchParams(bad),params);
    expect(directory.some(e=>inLandscape(e.meta,params))).toBe(false);
  }
});

test('pilot judgments require evidence, scoped roles and distinct stage claims',()=>{
  for(const id of baseline.pilot){
    const entity=archive.entities.find(e=>e.id===id)!;
    const review=entity.projectReview!;
    expect(review).toBeDefined();
    expect(profiles.byEntity.get(id)??[]).toEqual(review.functions.map(f=>f.role));
    for(const lang of languages)expect(review.locator[lang] && review.scope[lang]).toBeTruthy();
  }
  expect(archive.entities.find(e=>e.id==='wafer-space')?.disclosure?.silicon?.stage).toBe('returned');
  expect(archive.tapeouts.find(t=>t.id==='tt10')?.status).toBe('cancelled');
  const copy=structuredClone(archive);
  const entity=copy.entities.find(e=>e.id==='opentitan')!;
  const review=entity.projectReview!;
  review.notApplicable=['rtl'];
  expect(()=>validateArchive(copy)).toThrow(/contradictory layer/);
  delete review.notApplicable;
  review.functions[0].source='tt01-report';
  expect(()=>validateArchive(copy)).toThrow(/missing project evidence/);
  const withdrawn=structuredClone(archive);
  const spade=withdrawn.entities.find(e=>e.id==='spade')!;
  withdrawn.sources.find(s=>s.id===spade.projectReview!.functions[0].source)!.verification='pending';
  expect(profilesFor(withdrawn,profileCopy('.')).byEntity.has('spade')).toBe(false);
  expect(()=>profilesFor(withdrawn,profileCopy('.'),true)).toThrow(/evidence/);
});

test('a Taiwan Chinese project correction changes its translation receipt only',()=>{
  const snapshot=prepare('.',batches('.').find(b=>b.name==='tt01')!);
  const before=revisions(snapshot);
  snapshot.data.entities.find(e=>e.id==='tiny-tapeout')!.projectReview!.locator['zh-tw']+='（修訂）';
  const after=revisions(snapshot);
  expect(after['zh-tw']).not.toBe(before['zh-tw']);
  expect({...after,'zh-tw':before['zh-tw']}).toEqual(before);
});
