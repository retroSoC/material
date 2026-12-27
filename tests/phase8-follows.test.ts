import {expect,test} from 'vitest';
import {digest} from '../tools/editorial/batch';
import {archive,profiles} from '../site/src/lib/catalog';
import {landscape,inLandscape} from '../site/src/lib/landscape';
import {roleKeys} from '../site/src/lib/functions';
import {matches as wiki} from '../site/src/lib/browse';
import {listing} from '../site/src/lib/records';
import {feedItems,matches,parseRules,caseCount,advance} from '../site/src/lib/follows';
import {followRequest} from '../site/src/lib/follow-links';

test('every project function intersection agrees with the wiki, including no classification',()=>{
  const directory=landscape(archive,profiles.byEntity);
  const rows=listing('wiki','zh').filter(r=>r.meta.kind==='project');
  for (let mask=0;mask<256;mask++) {
    const role=mask?roleKeys.filter((_,i)=>mask&(1<<i)).join(','):'unclassified';
    const p=new URLSearchParams({role});
    const actual=directory.filter(r=>inLandscape(r.meta,p)).map(r=>r.project.id);
    expect(actual.sort()).toEqual(rows.filter(r=>wiki(r.meta,p)).map(r=>r.id).sort());
  }
});

test('a rule needs one occurrence and one version, preserving update and withdrawal behavior',()=>{
  const items=feedItems(archive,'zh',digest);
  const targets=['yosys','openroad'];
  const rules=parseRules([{uses:targets},{uses:[...targets].reverse()},{entity:'risc-v',scope:'related'}]);
  expect(rules).toHaveLength(2);
  expect(caseCount(items,targets)).toBe(4);
  expect(caseCount(items,[...targets,'risc-v'])).toBe(1);
  const basilisk=items.find(i=>i.id==='basilisk-paper-news')!;
  expect(matches(basilisk,rules)).toBe(true);
  const split={...basilisk,conditions:[{projects:[],topics:[],cases:targets.map(t=>({event:'same',version:t,targets:[t]}))}]};
  expect(matches(split,[rules[0]])).toBe(false);
  const first=advance(undefined,1,items,rules);
  const next=advance(first,2,feedItems(archive,'en',digest),rules);
  expect(next.updates).toEqual({added:[],corrected:[],withdrawn:[]});
  const corrected=advance(next,3,items.map(i=>i===basilisk?{...i,hash:'new'}:i),rules);
  expect(corrected.updates.corrected).toEqual([basilisk.id]);
  expect(advance(corrected,4,items.filter(i=>i!==basilisk),rules).updates.withdrawn).toEqual([basilisk.id]);
  for (const query of ['uses=yosys,missing','uses=yosys&scope=related','entity=risc-v&scope=bad',
    'uses=yosys,yosys','entity=risc-v&topic=eda','uses=','entity=risc-v&entity=risc-v'])
    expect(followRequest(new URLSearchParams(query),[],['eda'],['risc-v'],targets)).toBeNull();
  expect(()=>parseRules([{uses:targets,project:'yosys'}])).toThrow();
});
