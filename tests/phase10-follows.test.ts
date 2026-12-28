import {expect,test} from 'vitest';
import {loadArchive} from '../tools/archive';
import {digest} from '../tools/editorial/batch';
import {followRequest} from '../site/src/lib/follow-links';
import {
  advance, changeRules, emptyUpdates, feedItems, importedRules, matchingItems, parseRules, subscriptionVersion,
} from '../site/src/lib/follows';

const data=loadArchive();
const items=feedItems(data,'en',digest);
const projects=data.entities.filter(p=>p.kind==='project').map(p=>p.id);
const request=(search:string)=>followRequest(new URLSearchParams(search),projects,['eda'],[],[]);
const comparison={compareProjects:['yosys','opentitan']};
const rtl={layer:'rtl',access:'partial'};
const ids=(rules:unknown[])=>matchingItems(items,parseRules(rules)).map(i=>i.id).sort();

test('a comparison is an exact set of two or three reviewed projects, never a story filter',()=>{
  const three={compareProjects:['tinyqv','yosys','opentitan']};
  expect(request('compareProjects=yosys,opentitan')).toEqual({compareProjects:['opentitan','yosys']});
  expect(ids([three,comparison])).toEqual(['opentitan','tinyqv','yosys']);
  expect(parseRules([three,{compareProjects:[...three.compareProjects].reverse()}])).toHaveLength(1);
  const legacy=parseRules([{project:'yosys',topic:''},{entity:'opentitan',scope:'all'},{uses:['yosys']}]);
  expect(matchingItems(items,legacy).length).toBeGreaterThan(0);
  expect(matchingItems(items,legacy).some(row=>row.path==='wiki')).toBe(false);
  for(const bad of ['compareProjects=','compareProjects=yosys','compareProjects=yosys,opentitan,',
    'compareProjects=yosys,yosys','compareProjects=yosys,opentitan,missing',
    'compareProjects=opentitan,yosys,tinyqv,openroad','compareProjects=yosys,opentitan&role=eda',
    'compareProjects=opentitan,yosys&compareProjects=opentitan,yosys','compareProjects=yosys,sky130'])
    expect(request(bad),bad).toBeNull();
});

test('purpose, every role and one explicit layer/status pair must occur on the same project',()=>{
  const selected=request('layer=rtl&access=partial&role=soc,ip&purpose=design');
  expect(selected).toEqual({...rtl,purpose:'design',role:'ip,soc'});
  expect(ids([selected])).toEqual(['core-v-devkit']);
  expect(ids([rtl])).toEqual(['core-v-devkit','tropic01']);
  expect(ids([{...rtl,purpose:'tool'}])).toEqual([]);
  expect(ids([{...rtl,role:'eda'}])).toEqual([]);
  expect(ids([{purpose:'batch'}])).toContain('tiny-tapeout');
  expect(ids([{role:'ip,soc'}])).toContain('opentitan');
  expect(ids([{layer:'rtl',access:'na'}])).toContain('fsic');
  expect(ids([{layer:'rtl',access:'unknown'}])).not.toContain('fsic');
  for(const bad of ['purpose=','purpose=invalid','purpose=tool&unknown=1','purpose=tool&purpose=design',
    'purpose=tool&layer=rtl','access=partial','layer=rtl&access=','layer=&access=open',
    'layer=unknown&access=unknown','layer=rtl&access=public','role=','role=eda,eda','role=eda,unknown',
    'role=unclassified,soc','role=eda&role=ip','role=pdk','topic=eda&role=eda','uses=yosys&role=eda',
    'layer=rtl&access=partial&project=tropic01','layer=rtl&access=partial&layer=gds'])
    expect(request(bad),bad).toBeNull();
});

test('version 4 preference files do not reinterpret or widen older rules',()=>{
  const old=[{project:'yosys',topic:''},{uses:['yosys']},{region:'us',placeRole:''}];
  const modern=[...old,comparison,rtl,{role:'soc,ip'},{role:'ip,soc'}];
  const parsed=importedRules({version:4,rules:modern});
  expect(subscriptionVersion(parsed)).toBe(4);
  expect(parsed).toHaveLength(6);
  for(const version of [1,2,3]){
    expect(subscriptionVersion(importedRules({version,rules:old.slice(0,version)}))).toBe(version);
    for(const rule of [comparison,rtl,{role:'ip'},{purpose:'tool'}])
      expect(()=>importedRules({version,rules:[...old.slice(0,version),rule]})).toThrow();
  }
  for(const rule of [{},{role:'constructor'}, {layer:'rtl'}, {access:'partial'}, {role:['eda']},
    {compareProjects:'yosys,opentitan'},{compareProjects:['yosys','yosys']},{compareProjects:['yosys']},
    {...comparison,topic:'eda'},{...rtl,scope:'all'},{...rtl,entity:'yosys'}])
    expect(()=>importedRules({version:4,rules:[old[0],rule]})).toThrow();
});

test('project and evidence changes coalesce across rules and language switches',()=>{
  const rules=parseRules([comparison,{purpose:'design',role:'soc,ip'}]);
  const before=advance(undefined,101,items,rules);
  expect(advance(before,102,feedItems(data,'zh-tw',digest),rules).updates).toEqual(emptyUpdates());
  const updated=structuredClone(data);
  const row=updated.entities.find(e=>e.id==='opentitan')!;
  row.projectReview!.scope['zh-tw']+=' (2)';
  const next=advance(before,102,feedItems(updated,'zh',digest),rules);
  expect(next.updates.corrected).toEqual(['opentitan']);
  const evidence=structuredClone(data);
  evidence.sources.find(s=>s.id===row.projectReview!.source)!.name.en+=' (2)';
  expect(advance(before,102,feedItems(evidence,'en',digest),rules).updates.corrected).toEqual(['opentitan']);
  const bodies=feedItems(data,'en',digest,id=>id==='opentitan'?'article correction':undefined);
  expect(advance(before,102,bodies,rules).updates.corrected).toEqual(['opentitan']);
  expect(JSON.stringify(next)).not.toContain(row.projectReview!.scope['zh-tw']);
});

test('a missing comparison member pauses the group without leaking a withdrawn project',()=>{
  const rules=parseRules([comparison]);
  const before=advance(undefined,101,items,rules);
  const withdrawn=structuredClone(data);
  const entity=withdrawn.entities.find(e=>e.id==='opentitan')!;
  withdrawn.sources=withdrawn.sources.filter(s=>s.id!==entity.projectReview!.source);
  const newer=feedItems(withdrawn,'en',digest);
  expect(matchingItems(newer,rules)).toEqual([]);
  expect(matchingItems(newer,parseRules([comparison,{purpose:'tool',role:'eda'}])).some(i=>i.id==='yosys')).toBe(true);
  const after=advance(before,102,newer,rules);
  expect(after.seen).toEqual({});
  expect(after.updates).toEqual({added:[],corrected:[],withdrawn:['opentitan']});
  expect(JSON.stringify(after)).not.toContain(entity.name.en);
  expect(JSON.stringify(after)).not.toContain(entity.projectReview!.source);
  expect(advance(after,103,items,rules).updates.withdrawn).toEqual([]);
});

test('projects leaving or entering a filter are distinguished from withdrawals',()=>{
  const rules=parseRules([rtl]);
  const before=advance(undefined,101,items,rules);
  const updated=structuredClone(data);
  const item=updated.entities.find(e=>e.id==='tropic01')!;
  item.disclosure!.layers.find(l=>l.layer==='rtl')!.access='open';
  const nextItems=feedItems(updated,'en',digest);
  const after=advance(before,102,nextItems,rules);
  expect(after.updates.left).toEqual(['tropic01']);
  expect(after.updates.withdrawn).toEqual([]);
  expect(advance(after,103,items,rules).updates.added).toEqual(['tropic01']);
  const removed=advance(after,103,nextItems.filter(i=>i.id!=='tropic01'),rules);
  expect(removed.updates.withdrawn).toEqual(['tropic01']);
  expect(removed.updates.left).toBeUndefined();
});

test('adding and importing unrelated rules preserves an unread exit until a rule matches it again',()=>{
  const rules=parseRules([rtl]);
  const before=advance(undefined,101,items,rules);
  const updated=structuredClone(data);
  updated.entities.find(e=>e.id==='tropic01')!.disclosure!.layers[0].access='open';
  const current=feedItems(updated,'zh-tw',digest);
  const exited=advance(before,102,current,rules);
  const added=parseRules([...rules,{project:'yosys',topic:''}]);
  const edited=changeRules(exited,102,current,added);
  expect(edited.updates.left).toEqual(['tropic01']);
  const imported=importedRules({version:4,rules:[{purpose:'tool'}]});
  const merged=changeRules(edited,102,current,[...added,...imported]);
  expect(merged.updates.left).toEqual(['tropic01']);
  expect(advance(merged,103,current,[...added,...imported]).updates.left).toEqual(['tropic01']);
  const restored=changeRules(merged,102,current,[...added,...imported,{purpose:'design'}]);
  expect(restored.seen.tropic01).toBeTruthy();
  expect(restored.updates).toEqual(emptyUpdates());
});
