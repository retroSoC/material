import { expect, it } from 'vitest';
import { loadArchive } from '../tools/archive';
import { profileCopy } from '../tools/editorial/batch';
import { historicalEdition } from '../tools/editorial/history';
import { profilesFor } from '../site/src/lib/profiles';
import { matches } from '../site/src/lib/browse';
import { tapeoutIndex, tapeoutSummary } from '../tools/tapeouts';

const data=loadArchive();
const text=profileCopy('.')!;
const profiles=profilesFor(data,text,true);

it('filters by intersecting functions while preserving archive kinds',()=>{
  const row={text:'',kind:'project',roles:profiles.byEntity.get('tinyqv'),
    facets:[{year:'2025',region:'unknown',milestone:false,projects:[],topics:[]}]};
  expect(matches(row,new URLSearchParams('role=ip,soc&type=project'))).toBe(true);
  expect(matches(row,new URLSearchParams('role=ip,soc,eda'))).toBe(false);
  expect(profiles.byEntity.size).toBeGreaterThanOrEqual(12);
  expect(profiles.byEntity.get('analogcoder')).toEqual(['eda','analog','ai']);
  expect(data.entities.find(e=>e.id==='ics55')?.kind).toBe('technology');
});

it('keeps exact process names and removes unavailable evidence in a partial release',()=>{
  expect(profiles.kits.map(k=>k.id)).toEqual(['sky130','gf180mcu','sg13g2','ics55']);
  const runs=profiles.kits.flatMap(k=>k.runs.map(r=>r.id));
  expect(runs).toContain('ttihp26b');
  expect(runs).not.toContain('ttihp27a');
  expect(runs).not.toContain('tt10');
  expect(new Set(runs).size).toBe(runs.length);
  const changed={...data,sources:data.sources.filter(s=>!['ecos-results','ecc-ics-toolchain','sky-preview'].includes(s.id))};
  expect(()=>profilesFor(changed,text,true)).toThrow('Missing project function evidence ecos-factory-ip');
  expect(profilesFor(changed,text).byEntity.has('ecos-factory-ip')).toBe(false);
  const kitOnly={...data,sources:data.sources.filter(s=>s.id!=='sky-preview')};
  expect(()=>profilesFor(kitOnly,text,true)).toThrow('Missing kit evidence');
  const filtered=profilesFor(changed,text).kits;
  expect(filtered.find(k=>k.id==='ics55')).toMatchObject({tools:[],design:undefined});
  expect(filtered.some(k=>k.id==='sky130')).toBe(false);
  expect(profilesFor(data,null).kits).toEqual([]);
});

it('extends the signed baseline without deriving deliveries or rewriting metrics',()=>{
  const baseline=historicalEdition('.',72);
  expect(baseline.last?.sequence).toBe(72);
  const before=baseline.data;
  const projects=(d:typeof before)=>d.entities.filter(p=>p.kind==='project' && p.disclosure?.layers.length);
  expect(projects(data).length-projects(before).length).toBeGreaterThanOrEqual(8);
  const stages=(d:typeof before)=>d.tapeouts.filter(t=>t.progress?.length);
  expect(stages(data).length-stages(before).length).toBeGreaterThanOrEqual(6);
  expect(tapeoutSummary(tapeoutIndex(data))).toEqual(tapeoutSummary(tapeoutIndex(before)));
  expect(data.tapeouts.find(r=>r.id==='tt09')?.progress?.map(p=>p.stage)).toEqual(['submitted']);
  const events=data.events.filter(e=>!before.events.some(b=>b.id===e.id));
  expect(events.filter(e=>e.on<'2018').length).toBeGreaterThanOrEqual(6);
  expect(events.filter(e=>e.location).length).toBeGreaterThanOrEqual(10);
  for(const id of ['shakti-iris','umsa-bootcamp','coriolis','jaramillo-test-design'])
    expect(events.some(e=>e.entity===id)).toBe(true);
  expect(events.find(e=>e.id==='rv-milpitas')?.on).toBe('2017-11');
  for(const id of ['ics55-news','yanqihu-silicon']){
    const item=data.news.find(n=>n.id===id)!;
    expect(data.sources.find(s=>s.id===item.source)?.published).toBeUndefined();
  }
});
