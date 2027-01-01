import {bilingualContent} from '../site/src/lib/record-keys';
import {describe,it,expect} from 'vitest';
import {loadArchive,readWiki} from '../tools/archive';
import { languages } from '../schemas/archive';
import {history,replay} from '../tools/editorial/history';
import {digest} from '../tools/editorial/batch';
import {eventIndexes} from '../tools/dataset/files';
import {geography,placeIndex,locationRows,matchesGeo} from '../site/src/lib/places';
import {channels} from '../site/src/lib/subscriptions';
import {advance,feedItems,matches,parseRules} from '../site/src/lib/follows';
import {followRequest} from '../site/src/lib/follow-links';
import {eventFacet,matchesEvent} from '../site/src/lib/event-filter';
import {knowledge} from '../site/src/lib/knowledge/library';
import {answer} from '../site/src/lib/knowledge/answer';
import {makeIndex} from '../site/src/lib/knowledge/search';

const data=loadArchive();
const index=placeIndex(data);
const rows=locationRows(data);
const get=(id:string)=>data.events.find(e=>e.id===id)!;
const pick=(id:string)=>rows.find(e=>e.id===id)!;
// Pair the current test archive with its own four-language articles.
const articles=readWiki(data);
const wiki=Object.fromEntries(data.entities.map(({id})=>[id,Object.fromEntries(
  languages.map(lang=>[lang,articles[id+'/'+lang+'.md']]))])) as ReturnType<typeof replay>['wiki'];
const db=knowledge({...data,revision:95,updatedAt:'2026-12-28T00:00:00Z',versions:{},wiki},
  {from:94,revision:95,added:[],modified:[],removed:[],invalidated:[]});
const search=makeIndex(db);

describe('second geography pass and role-specific queries',()=>{
  it('keeps event IDs, dates and roles stable outside the reviewed gaps',()=>{
    const log=history('.');
    const prev=replay(log.slice(0,94)).data;
    // Check the original geography pass on its own edition. Later authorship
    // evidence can change text and sources without changing place assignments.
    const reviewed=replay(log.slice(0,101)).data;
    const byId=new Map(reviewed.events.map(e=>[e.id,e]));
    const locationsById=(input:typeof data)=>new Map(locationRows(input).map(row=>[row.id,row]));
    // Preserve the full historical comparison, including the original wording.
    const beforeCopyEdit=replay(log.slice(0,102)).data;
    expect(locationsById(beforeCopyEdit)).toEqual(locationsById(reviewed));
    // Only English location notes were reworded. Compare all other review fields
    // (including the source and both Chinese notes) as well as the geographic index.
    type Review=(typeof data.events)[number]['placeReview'];
    const locationFacts=(review:Review|null)=>{
      if(!review)return review;
      const {en,ja,...translations}=review.note;
      if(ja!==undefined)expect(ja.trim()).not.toBe('');
      expect(en.trim()).not.toBe('');
      return {...review,note:translations};
    };
    const locations=(input:typeof data)=>new Map(locationRows(input).map(({review,...row})=>
      [row.id,{...row,review:locationFacts(review)}]));
    const originalRows=data.events.filter(e=>byId.has(e.id));
    const additions=data.events.filter(e=>!byId.has(e.id));
    expect(additions.map(e=>e.id).sort()).toEqual(['fsic-2019','fsic-2024']);
    for(const e of additions) {
      expect(pick(e.id)).toMatchObject({geo:'located'});
      expect(pick(e.id).pairs).toContain('fr/venue');
      expect(e.location).toBe('place-'+e.id);
    }
    expect(locations({...data,events:originalRows})).toEqual(locations(reviewed));
    for(const event of originalRows){
      const prior=byId.get(event.id)!;
      expect([event.entity,event.kind,event.on,event.end,event.location,event.placeLinks,locationFacts(event.placeReview)])
        .toEqual([prior.entity,prior.kind,prior.on,prior.end,prior.location,prior.placeLinks,locationFacts(prior.placeReview)]);
    }
    const get=(id:string)=>byId.get(id)!;
    expect(new Set(rows.map(row=>row.id))).toEqual(new Set([...prev.events.map(e=>e.id),'fsic-2019','fsic-2024']));
    const old=placeIndex(prev);
    for(const e of prev.events){
      if(geography(e,old).geo==='located') expect(bilingualContent(get(e.id))).toEqual(e);
      else {
        const {placeReview,location,placeLinks,...original}=e;
        expect(get(e.id)).toMatchObject(original);
        expect(get(e.id).placeReview?.note.en).toBeTruthy();
      }
    }
    expect(rows.filter(r=>r.geo==='located')).toHaveLength(341+2);
    expect(rows.filter(r=>r.geo==='online')).toHaveLength(21);
    expect(rows.filter(r=>r.geo==='planned')).toHaveLength(15);
    expect(rows.filter(r=>r.geo==='insufficient')).toHaveLength(130);
    expect(pick('openroad-vlsid').links[0]).toMatchObject({status:'planned',on:'2020-01-04',end:'2020-01-08'});
    expect(pick('or1k-mor1kx-talk').pairs).toContain('de/venue');
    expect(pick('tt-sdr-demo').geo).toBe('insufficient');
  },45000);

  it('joins a region to the right role in a single occurrence',()=>{
    const event=get('spasics-launch');
    const fields=geography(event,index);
    const row=eventFacet(event,db.regions(event),undefined,fields);
    for(const [region,placeRole,expected] of [
      ['us','institution',false],['us','venue',true],['hu','institution',true],['hu','venue',false],
    ] as const) {
      const f={region,placeRole};
      expect(matchesGeo(fields,f)).toBe(expected);
      expect(matchesEvent(row,'event',f)).toBe(expected);
      expect(db.matches(db.entries.get(event.id)!,f)).toBe(expected);
    }
    expect(matchesGeo(pick('ufjf-pixel-semic'),{region:'br',placeRole:'venue'})).toBe(false);
    expect(matchesGeo(pick('openroad-vlsid'),{geo:'planned',region:'unknown'})).toBe(true);
    expect(matchesGeo(pick('openroad-vlsid'),{region:'in'})).toBe(false);
  });

  it('compares every regional channel with signed event IDs, including multi-event reports',()=>{
    const indexes=eventIndexes(data);
    const geoChannels=channels(data,'zh').filter(c=>c.type==='region');
    for(const [file,ids] of indexes){
      if(!file.startsWith('regions/'))continue;
      const region=file.slice(8,-5);
      const covered=new Set(ids);
      const reports=data.news.filter(n=>n.events.some(id=>covered.has(id))).map(n=>n.id).sort();
      expect(rows.filter(r=>matchesGeo(r,{region})).map(r=>r.id).sort()).toEqual([...ids].sort());
      if(region!=='unknown')expect(geoChannels.find(c=>c.id===region)?.reports.map(n=>n.id).sort()??[]).toEqual(reports);
    }
  });

  it('round-trips region rules without silently dropping a role or duplicating updates',()=>{
    const rules=parseRules([{region:'hu',placeRole:'institution'},{region:'us',placeRole:'venue'},{region:'hu',placeRole:'institution'}]);
    expect(rules).toHaveLength(2);
    const sync=(q:string)=>followRequest(new URLSearchParams(q),[],[],[],[],['hu','us']);
    expect(sync('region=hu&placeRole=institution')).toEqual(rules[0]);
    for(const q of ['region=hu&region=us','region=us&placeRole=unknown','region=hu&project=chip','placeRole=venue','region=zz'])
      expect(sync(q)).toBeNull();
    const items=feedItems(data,'en',digest);
    const launch=items.find(item=>item.eventIds.includes('spasics-launch'))!;
    expect(matches(launch,rules)).toBe(true);
    const first=advance(undefined,95,items,rules);
    const still=advance(first,96,feedItems(data,'zh',digest),rules);
    expect(still.updates).toEqual({added:[],corrected:[],withdrawn:[]});
    const after=advance(still,97,items.filter(item=>item.id!==launch.id),rules);
    expect(after.updates.withdrawn).toContain(launch.id);
    expect(Object.hasOwn(after.seen,launch.id)).toBe(false);
    const p=data.geography.find(g=>g.id==='geo-spasics-launch-hu')!;
    const altered={...data,geography:data.geography.map(g=>g===p?{...g,sources:g.sources.slice(0,1)}:g)};
    expect(advance(first,96,feedItems(altered,'zh',digest),rules).updates.corrected).toContain(launch.id);
  });

  it('answers 12 bilingual geographic questions with cited links and narrow uncertainty',()=>{
    for(const [id,zh,en,status,claim] of [
      ['spasics-launch','会场','Venue','answered','geo-spasics-launch-us'],
      ['spasics-launch','机构','Institution','answered','geo-spasics-launch-hu'],
      ['basilisk-release','地点','Locations for','answered','geo-basilisk-release-it'],
      ['croc-release','机构','Institution','answered','geo-croc-release-ch'],
      ['openroad-vlsid','计划会场','Planned venue','qualified','geo-openroad-vlsid-in'],
      ['openroad-vlsid','会场','Venue','insufficient',''],
      ['pico-workshop','地点','Location evidence for','qualified','pico-workshop'],
      ['ufjf-pixel-semic','会场','Venue','insufficient',''],
      ['tool-opinion','地点','Locations for','insufficient','tool-opinion'],
      ['yanqihu-tapeout','制造地','Fabrication site','insufficient',''],
      ['tt02-sent','制造地','Fabrication site','insufficient',''],
      ['not-an-event','机构','Institution','insufficient',''],
    ] as const) for(const lang of ['zh','en'] as const) {
      const query=(lang==='zh'?zh:en)+' '+id;
      const result=answer(db,search,query,lang);
      expect(result.status,query).toBe(status);
      if(claim)expect(result.claims.some(c=>c.id===claim&&c.evidence.length>0),query).toBe(true);
      else expect(result.claims).toHaveLength(0);
    }
  });
});

it('upgrades the pre-location baseline without false corrections, then detects real evidence edits',()=>{
  const rules=[{project:'tiny-tapeout',topic:''}];
  const items=feedItems(data,'en',digest);
  const previous=advance(undefined,94,items.map(i=>({...i,hash:i.legacyHash??i.hash})),rules);
  expect(Object.keys(previous.seen).length).toBeGreaterThan(0);
  const current=advance(previous,95,items,rules);
  expect(current.updates.corrected).toEqual([]);
  const id=Object.keys(previous.seen)[0];
  const changed=advance({...previous,seen:{...previous.seen,[id]:'old'}},95,items,rules);
  expect(changed.updates.corrected).toContain(id);
  expect(advance(current,96,items.map(i=>i.id===id?{...i,hash:'edited'}:i),rules).updates.corrected).toContain(id);
});

it('includes venue evidence even in a mixed or planned location note',()=>{
  for(const [id,ref] of [['ufjf-pixel-semic','ev81-semic'],['openroad-vlsid','r83b-vlsid']]){
    const out=answer(db,search,'Locations for '+id,'en');
    expect(out.claims[0].evidence.map(r=>r.id)).toContain(ref);
  }
});
