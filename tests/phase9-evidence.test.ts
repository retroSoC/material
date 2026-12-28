import { expect, it } from 'vitest';
import { history, replay } from '../tools/editorial/history';
import { loadArchive } from '../tools/archive';
import { eventIndexes } from '../tools/dataset/files';
import { placeIndex, eventRegions } from '../site/src/lib/places';

it('accounts for all 424 v93 geography gaps without assigning a venue to a plan',()=>{
  const before=replay(history('.').slice(0,93)).data;
  const after=loadArchive();
  const byId=new Map(after.events.map(e=>[e.id,e]));
  const incoming=before.events.filter(e=>!e.location&&!e.placeReview);
  expect(incoming).toHaveLength(424);
  const groups=new Map<number,Record<string,number>>();
  for(const old of incoming){
    const current=byId.get(old.id)!;
    const {location,placeLinks,placeReview,sources,...other}=current;
    expect({...other,sources:old.sources}).toEqual(old);
    expect(sources).toEqual(expect.arrayContaining(old.sources));
    expect(placeReview?.note.zh).toBeTruthy();
    expect(placeReview?.note.en).toBeTruthy();
    expect(old.sources).toContain(placeReview!.source);
    const task=old.milestone||old.on.slice(0,4)<'2020'?80:old.kind==='release'?82:81;
    const counts=groups.get(task)??{};
    const state=placeReview!.status;
    counts[state]=(counts[state]??0)+1;
    groups.set(task,counts);
    if(state==='planned')expect(placeLinks!.every(link=>link.status==='planned')).toBe(true);
    if(state==='online'||state==='insufficient')expect(location||placeLinks).toBeUndefined();
  }
  expect(groups.get(80)).toEqual({located:27,planned:2,online:2,insufficient:32});
  expect(groups.get(81)).toEqual({located:106,planned:11,online:15,insufficient:44});
  expect(groups.get(82)).toEqual({located:81,planned:1,online:3,insufficient:100});
  for(const event of before.events.filter(e=>e.location||e.placeReview))
    expect(byId.get(event.id)).toEqual(event);
  expect(after.tapeouts).toEqual(expect.arrayContaining(before.tapeouts));
  expect(after.metrics).toEqual(expect.arrayContaining(before.metrics));
  const idx=placeIndex(after);
  expect(eventRegions(byId.get('spasics-launch')!,idx).sort()).toEqual(['hu','us']);
  expect(eventRegions(byId.get('ufjf-pixel-semic')!,idx)).toEqual(['br']);
  expect(eventRegions(byId.get('iitg-openroad-notice')!,idx)).toEqual(['unknown']);
  expect(eventRegions(byId.get('glayout-mlcad')!,idx).sort()).toEqual(['in','us']);
  const files=eventIndexes(after);
  const unknown=files.get('regions/unknown.json')!;
  expect(unknown).toHaveLength(213);
  const regions=[...files].filter(([file])=>file.startsWith('regions/')&&file!=='regions/unknown.json');
  expect(regions).toHaveLength(36);
  const located=new Set(regions.flatMap(([,rows])=>rows));
  expect(located.size).toBe(294);
  expect(unknown.some(id=>located.has(id))).toBe(false);
},30000);
