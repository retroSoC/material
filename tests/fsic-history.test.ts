import {expect,it} from 'vitest';
import {loadArchive,readWiki,validateArchive} from '../tools/archive';
import {languages} from '../schemas/archive';
import {auditPrograms,readPrograms,readSessions} from '../tools/events/audit';
import {programIndex,programRows} from '../site/src/lib/programs';
import {filterRow} from '../site/src/lib/program-search';

const data=loadArchive();
const directory=programIndex(data);
const programs=readPrograms();
const reports=auditPrograms(data,programs);
const get=(suffix:string)=>directory.items.get('fsic-'+suffix)!.detail;
const sessions=reports.flatMap(r=>r.matched.map(id=>directory.items.get(id)!));

it('accounts for every published schedule slot and attached subprogram without inflating the timeline',()=>{
  expect(reports.map(r=>[r.year,r.matched.length,r.todo])).toEqual([
    [2019,42,[]],[2022,34,[]],[2023,41,[]],[2024,59,[]],[2025,57,[]],[2026,63,[]],
  ]);
  expect(reports[4].days['2025-07-02']).toMatchObject({opening:1,talk:13,lightning:3});
  expect(reports[4].days['2025-07-03'].panel).toBe(1);
  expect(reports[4].days['2025-07-04'].closing).toBe(1);
  for (const {parent,items} of readSessions(programs)) {
    expect(directory.children.get(parent)?.map(i=>i.detail.id)).toEqual(
      items.filter(i=>i.kind!=='logistics').map(i=>i.id));
  }
  expect(directory.events.get('fsic-2024')).toMatchObject({programStart:'2024-06-18',on:'2024-06-19',end:'2024-06-21'});
  expect(directory.context.get('fsic-2022-invite')?.has('fsic-2022')).toBe(true);
  expect(directory.byEvent.has('fsic-2022-invite')).toBe(false);
  expect(directory.related.get('fsic-platform-slides')?.map(s=>s.detail.id)).toEqual(['fsic-2025-s066']);
  expect(directory.events.get('fsic-platform-slides')?.on).toBe('2025-07-02');
  expect(get('2025-s066').on).toBe('2025-07-04');
});

it('distinguishes absence, scheduled talks, split recordings and corrected video links',()=>{
  expect(get('2022-s026').status).toBe('absent');
  expect(get('2022-s027').status).toBe('confirmed');
  expect(get('2024-s042-a').status).toBe('tentative');
  expect(get('2019-s028').resources?.filter(r=>r.recording)).toHaveLength(2);
  expect(get('2022-s011').status).toBe('listed');
  const videos=sessions.flatMap(({detail})=>detail.resources?.filter(r=>r.recording)??[]);
  expect(new Set(videos.map(v=>v.recording!.url)).size).toBe(videos.length);
  for (const {detail} of sessions) {
    if(detail.status==='confirmed')expect(detail.resources?.some(r=>r.recording && r.checkedOn)).toBe(true);
  }
  for(const [id,term] of [['2023-s040','netlist splitting'],['2024-s005','EPFL'],['2022-s040','physical verification']]){
    expect(get(id).resources?.find(r=>r.recording)?.recording?.title).toContain(term);
  }
  for(const id of ['2026-s006','2026-s007']){
    const resources=get(id).resources!;
    for(const kind of ['code','slides','video'])expect(resources.some(r=>r.kind===kind)).toBe(true);
    expect(resources.find(r=>r.kind==='slides')?.availability).toBe('reachable');
  }
  expect(get('2026-s007').resources?.some(r=>r.kind==='paper')).toBe(true);
  expect(get('2025-s062').links?.some(l=>l.target==='ecos')).toBe(false);
});

it('validates every reverse edge, localized body, scoped credit and component relationship',()=>{
  const wiki=readWiki(data);
  const targets=new Set<string>();
  for(const {detail:d} of sessions){
    const ids=new Set((d.links??[]).map(l=>l.target));
    for(const credit of d.credits??[]){
      if(credit.actor)ids.add(credit.actor);
      else expect([...directory.names.values()].some(n=>n.pending.some(s=>s.detail.id===d.id))).toBe(true);
    }
    for(const id of ids){
      targets.add(id);
      expect(directory.related.get(id)?.filter(s=>s.detail.id===d.id)).toHaveLength(1);
    }
  }
  for(const id of targets)for(const lang of languages)expect(wiki[id+'/'+lang+'.md']).toBeTruthy();
  expect(directory.entities.get('greyhound')?.aliases).not.toContain('CV32E40X');
  expect(get('2025-s014').links).toContainEqual(expect.objectContaining({
    relation:'integrates',subject:'greyhound',target:'fsic-cv32e40x',
  }));
  for(const lang of languages){
    const rows=programRows(directory,lang);
    const query=new URLSearchParams('year=2025&edition=fsic-2025&person=leo-moser');
    expect(rows.filter(r=>filterRow(r,query,lang))).toHaveLength(3);
    query.set('topic','FABulous');
    expect(rows.filter(r=>filterRow(r,query,lang)).map(r=>r.id)).toEqual(['fsic-2025-s014']);
  }
});

it('reuses established project and person IDs and distinguishes scopes',()=>{
  for(const [detail,object] of [['2026-s045','tinywhisper'],['2026-s015','dtu-teaching'],
    ['2025-s058','croc'],['2024-s018','basilisk'],['2019-s034','matthew-guthaus'],
    ['2025-s017','tiny-platform'],['2025-s017','fsic-tt07']]){
    expect(directory.related.get(object)?.map(r=>r.detail.id)).toContain('fsic-'+detail);
  }
  expect(directory.related.has('tiny-tapeout')).toBe(false);
  expect(get('2026-s027').credits?.[0].actor).toBe(get('2024-s014').credits?.[0].actor);
  for(const id of ['2019-s037','2022-s040']){
    const links=get(id).links!.map(r=>r.target);
    expect(links).toContain('fsic-physical-verification');
    expect(links).not.toContain('fsic-verification');
  }
});

it('blocks mismatched metadata and cross-edition groups',()=>{
  const altered=structuredClone(data);
  const slot=altered.events.find(e=>e.id==='fsic-2024')!.details!.find(d=>d.partOf)!;
  slot.partOf='fsic-2023-s002';
  const film=altered.events.find(e=>e.id==='fsic-2025')!.details!.flatMap(d=>d.resources??[]).find(r=>r.recording)!;
  film.recording!.url='https://peertube.f-si.org/api/v1/videos/wrong';
  expect(()=>validateArchive(altered)).toThrow(/invalid parent session/);
  expect(()=>validateArchive(altered)).toThrow(/recording metadata/);
});
