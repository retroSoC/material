import {bilingualContent} from '../site/src/lib/record-keys';
import {expect,it} from 'vitest';
import {loadArchive,validateArchive} from '../tools/archive';
import {eventIndexes} from '../tools/dataset/files';
import {history,replay} from '../tools/editorial/history';
import {groupEvents,locate} from '../site/src/lib/atlas';
import {eventLabel} from '../site/src/lib/i18n';
import {documentedPlaces,eventRegions,placeIndex} from '../site/src/lib/places';
import {revisions} from '../tools/editorial/batch';
import {fixture} from './editorial-fixture';

const data=loadArchive(), index=placeIndex(data);
const record=(id:string)=>data.events.find(e=>e.id===id)!;
const options={year:'',topic:'',region:'',role:''};

it('reconciles the signed v91 event set, its 71 coded events and the 12 reviewed pilots',()=>{
  const base=replay(history('.').slice(0,91)).data;
  const original=locate(base);
  expect(base.events).toHaveLength(507);
  expect(original).toHaveLength(71);
  expect(new Set(original.map(i=>i.point.region)).size).toBe(21);
  expect(original.filter(i=>i.point.role==='venue')).toHaveLength(48);
  expect(original.filter(i=>i.point.year==='2026')).toHaveLength(21);
  expect(base.events.filter(e=>e.on.startsWith('2026'))).toHaveLength(160);
  for(const {event,place} of original){
    expect(bilingualContent(documentedPlaces(record(event.id),index))).toContainEqual(place);
    expect(place.sources.every(id=>base.sources.find(s=>s.id===id)?.verification==='checked')).toBe(true);
  }
  const pilots=["singapore-museum","yanqihu-tapeout","basilisk-release","openroad-ucsd","oshcamp-talks","pico-workshop","munich-submission","efcl-bari-call","croc-release","agent-ppa","hanyang-tiny-thesis","tool-opinion"];
  expect(base.events.filter(e=>pilots.includes(e.id)&&!e.location)).toHaveLength(12);
  const expected=['sg','cn','ch,it','us','gb','unknown','de','unknown','ch,it','cn','kr','unknown'];
  expect(pilots.map(id=>eventRegions(record(id),index).sort().join(','))).toEqual(expected);
  const indexes=eventIndexes(data);
  for(const e of data.events) {
    const keys=[...indexes].filter(([k,ids])=>k.startsWith('regions/')&&ids.includes(e.id));
    expect(keys.map(([k])=>k.slice(8,-5)).sort()).toEqual(eventRegions(e,index).sort());
  }
  expect(eventLabel(record('efcl-bari-call'),'zh')).toBe('开放报名');
  expect(eventLabel(record('umsa-sessions'),'en')).toBe('Event start');
  expect(eventLabel({...record('tt01-opens'),location:'berkeley-us'},'zh')).toBe('开放投稿');
},30000);

it('counts one event for multiple institutions in one country and filters roles before deduplication',()=>{
  const points=locate(data).filter(i=>i.event.id==='basilisk-release').map(i=>i.point);
  expect(points.length).toBe(2);
  const world=groupEvents([...points,...points],options);
  expect(world.total).toBe(1);
  expect(world.counts).toEqual(new Map([['ch',1],['it',1]]));
  const extra={...points[0],role:'venue' as const};
  expect(groupEvents([...points,extra],{...options,region:points[1].region,role:'venue'}).visible.size).toBe(0);
  expect(groupEvents([...points,extra],{...options,role:'venue'}).total).toBe(1);
  expect(documentedPlaces(record('basilisk-release'),new Map())).toEqual([]);
  expect(eventRegions(record('umsa-sessions'),new Map())).toEqual(['unknown']);
});

it('rejects conflicting, uncited, withdrawn or invalid place links',()=>{
  const e=record('basilisk-release'), links=e.placeLinks!, link=links[0];
  const check=(patch:object)=>validateArchive({...data,events:data.events.map(row=>row===e?{...e,...patch}:row)});
  for(const patch of [
    {location:link.place},{placeLinks:[link,link]},{placeLinks:[{...link,source:'tt01-report'}]},
    {placeLinks:[{...link,place:'missing-place'}]},{placeReview:undefined},
    {placeReview:{...e.placeReview,status:'conflict'}},{placeReview:{...e.placeReview,note:{zh:'缺少英文'}}},
    {placeLinks:[{...link,on:'2025',end:'2024'}]},{openingType:'event'},
  ]) expect(()=>check(patch)).toThrow();
  expect(()=>validateArchive({...data,geography:data.geography.filter(p=>p.id!==link.place)})).toThrow(/unknown geography/);
  const online=record('pico-workshop');
  expect(()=>validateArchive({...data,events:data.events.map(r=>r===online?{...r,location:'place-umsa-sessions'}:r)})).toThrow(/conflicts/);
  expect(()=>validateArchive({...data,events:data.events.map(r=>r===online?{...r,location:'place-umsa-sessions',
    placeReview:{...r.placeReview,status:'hybrid'}}:r)})).not.toThrow();
},30000);

it('binds the bilingual place explanation to its own language and the linked source to facts',()=>{
  const f=fixture();
  try{
    const snap=f.snapshot('yanqihu');
    const before=revisions(snap);
    const review=snap.data.events.find(e=>e.id==='yanqihu-tapeout')!.placeReview!;
    review.note.en+=' Translation edit.';
    const changed=revisions(snap);
    expect(changed.en).not.toBe(before.en);
    expect({...changed,en:before.en}).toEqual(before);
    review.source='another-source';
    expect(revisions(snap).facts).not.toBe(changed.facts);
  }finally{f.cleanup()}
},30000);

it('answers only the opening of registration, not a cancellation, a deadline or the school itself',async()=>{
  const {knowledge}=await import('../site/src/lib/knowledge/library');
  const {answer}=await import('../site/src/lib/knowledge/answer');
  const {makeIndex}=await import('../site/src/lib/knowledge/search');
  const signed=replay(history('.').slice(0,92));
  const db=knowledge({...signed.data,revision:92,updatedAt:'2026-12-28T00:00:00Z',versions:{},wiki:signed.wiki},
    {from:91,revision:92,added:[],modified:[],removed:[],invalidated:[]});
  const index=makeIndex(db);
  for(const [question,lang] of [
    ['PULP 的 EFCL 巴里暑校何时开放报名？','zh'],
    ['When did PULP EFCL Bari summer school registration open?','en'],
  ] as const) expect(answer(db,index,question,lang)).toMatchObject({
    status:'answered', claims:[{id:'efcl-bari-call',text:expect.stringContaining('2026-11-04')}],
  });
  for(const [question,lang] of [
    ['PULP 的 EFCL 巴里暑校何时结束报名？','zh'],
    ['PULP 的 EFCL 巴里暑校何时取消报名？','zh'],
    ['When did PULP EFCL Bari summer school registration end?','en'],
    ['When was registration for the PULP EFCL summer school in Bari cancelled?','en'],
    ['When did PULP EFCL Bari summer school registration open and close?','en'],
    ['When was the PULP EFCL summer school in Bari held?','en'],
  ] as const) expect(answer(db,index,question,lang)).toMatchObject({status:'insufficient',claims:[]});
},30000);
