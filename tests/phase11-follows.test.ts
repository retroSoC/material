import {expect,test} from 'vitest';
import {loadArchive} from '../tools/archive';
import {digest} from '../tools/editorial/batch';
import {advance,feedItems,importedRules,matchingItems,parseRules,subscriptionVersion} from '../site/src/lib/follows';
import {followRequest} from '../site/src/lib/follow-links';
import {correctionDraft,parseCorrection,triage} from '../site/src/lib/correction';
import {languages} from '../schemas/archive';

const data=loadArchive();
const items=feedItems(data,'en',digest);
const design='tt06-910-kianv', run='tt06';
const designs=items.filter(i=>i.design).map(i=>i.id);
const runs=items.filter(i=>i.shuttle).map(i=>i.id);
const request=(q:string)=>followRequest(new URLSearchParams(q),[],[],[],[],[],designs,runs);
const ids=(rules:unknown[])=>matchingItems(items,parseRules(rules)).map(i=>i.id).sort();

test('one design produces one result across multiple observations, languages and matching run rules',()=>{
  expect(ids([{design}])).toEqual([design]);
  expect(ids([{run},{design},{run}])).toEqual(ids([{run}]));
  expect(ids([{run}])).toEqual([run,...items.filter(i=>i.design?.run===run).map(i=>i.id)].sort());
  expect(designs).toContain('tt05-654-kianv');
  expect(runs).not.toContain('mpw7');
  expect(runs).toContain('tt10');
  expect(ids([{run:'tt10'}])).toEqual(['retrosoc-tt10-intent','tt10']);
  const rules=parseRules([{design},{run}]);
  const before=advance(undefined,108,items,rules);
  for(const lang of languages){
    const snapshot=advance(before,109,feedItems(data,lang,digest),rules);
    expect(snapshot.updates).toEqual({added:[],corrected:[],withdrawn:[]});
  }
  const old=parseRules([{project:'kianv',topic:''},{entity:'kianv',scope:'all'},{role:'ip'}]);
  expect(matchingItems(items,old).every(item=>!item.design && !item.shuttle)).toBe(true);
});

test('only exact single-field design/run previews and v5 imports can enable the new scopes',()=>{
  expect(request('design='+design)).toEqual({design});
  expect(request('run=tt06')).toEqual({run});
  for(const q of ['run=mpw7','run=','design=tt06','design=unknown','run=../tt06','run=tt06&run=tt06',
    'design='+design+'&design='+design,'design='+design+'&run=tt06','design='+design+'&role=ip','run=tt06&scope=all'])
    expect(request(q),q).toBeNull();
  for(const version of [1,2,3,4])for(const rule of [{design},{run}])
    expect(()=>importedRules({version,rules:[rule]})).toThrow();
  for(const rule of [{design,run},{design:''},{design:[design]},{run:'../tt06'},{run,entity:'kianv'}])
    expect(()=>importedRules({version:5,rules:[rule]})).toThrow();
  const rules=importedRules({version:5,rules:[{design},{run},{run},{project:'kianv',topic:''}]});
  expect(subscriptionVersion(rules)).toBe(5);
  expect(rules).toHaveLength(3);
});

test('changes to supporting facts and sources notify once and disappear on withdrawal',()=>{
  const rules=parseRules([{design},{run}]);
  const before=advance(undefined,1,items,rules);
  const copy=structuredClone(data);
  const claim=copy.events.find(e=>e.id==='kianv-dual-boot')!.designLinks!.find(d=>d.id===design)!;
  claim.note.ja+='（改訂）';
  expect(advance(before,2,feedItems(copy,'zh',digest),rules).updates.corrected).toEqual([design]);
  const changed=structuredClone(data);
  changed.sources.find(s=>s.id==='p99-kianv06-pin')!.name.en+=' revised';
  expect(advance(before,2,feedItems(changed,'ja',digest),rules).updates.corrected).toEqual([design]);
  const other=structuredClone(data);
  other.events.find(e=>e.id==='kianv-dual-boot')!.designLinks!.find(d=>d.id!==design)!.note.en+=' revised';
  expect(advance(before,2,feedItems(other,'en',digest),rules).updates.corrected).toEqual([]);
  copy.news=copy.news.filter(n=>!n.events.some(id=>['kianv-dual-boot','kianv-boot-demo'].includes(id)));
  copy.events=copy.events.filter(e=>e.id!=='kianv-dual-boot');
  const reduced=advance(before,2,feedItems(copy,'en',digest),rules);
  expect(reduced.updates.corrected).toEqual([design]);
  copy.events=copy.events.filter(e=>e.id!=='kianv-boot-demo');
  const withdrawn=advance(reduced,3,feedItems(copy,'en',digest),rules);
  expect(withdrawn.updates.withdrawn).toEqual([design]);
  expect(withdrawn.updates.corrected).toEqual([]);
  expect(withdrawn.seen).not.toHaveProperty(design);
  const restored=advance(withdrawn,4,items,rules);
  expect(restored.updates.withdrawn).toEqual([]);
  expect(restored.updates.added).toEqual([design]);
  const runEdit=structuredClone(data);
  runEdit.tapeouts.find(r=>r.id===run)!.progress![0].note.en+=' revised';
  expect(advance(before,2,feedItems(runEdit,'zh-tw',digest),rules).updates.corrected).toEqual([run]);
});

test('a correction must cite this event and this design, even if siblings share some evidence',()=>{
  const event=data.events.find(e=>e.id==='kianv-dual-boot')!;
  const url=(s:string)=>data.sources.find(row=>row.id===s)!.url;
  const originals=event.sources.map(url);
  const claims=event.designLinks!.map(link=>({id:link.id,sources:link.sources.map(url)}));
  const input={id:event.id,design,revision:109,source:url('p99-kianv06-pin'),
    suggestion:'Check the demonstration scope.',evidence:'https://example.org/note'};
  const c=parseCorrection(input);
  expect(c.design).toBe(design);
  expect(correctionDraft(c)).toContain('Design instance\n'+design);
  expect(correctionDraft(c)).toContain(JSON.stringify(c));
  expect(correctionDraft(c,true)).not.toContain('For editorial review');
  const seen=new Set<string>();
  expect(triage(c,109,originals,seen)).toBe('return-for-revision');
  expect(triage({...c,source:url('p99-kianv05-pin')},109,originals,seen,claims)).toBe('return-for-revision');
  expect(triage({...c,design:'missing'},109,originals,seen,claims)).toBe('return-for-revision');
  expect(triage(c,109,originals,seen,claims)).toBe('needs-editor');
  expect(triage(c,109,originals,seen,claims)).toBe('duplicate');
  expect(triage(c,110,originals,seen,claims)).toBe('return-for-revision');
  for(const link of claims)expect(triage({...c,source:url('kianv-boot'),design:link.id},109,originals,seen,claims)).toBe('needs-editor');
  for(const value of ['',[],null,'../../test'])expect(()=>parseCorrection({...c,design:value})).toThrow();
});
