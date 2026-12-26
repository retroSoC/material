import { expect,test } from 'vitest';
import { archive, source, relatedEvents, reports } from '../site/src/lib/catalog';
import { metadata } from '../site/src/lib/records';
import { byEvent } from '../site/src/lib/coverage';
import { trails } from '../site/src/lib/trails';
import { offers, readOffer, suggestions } from '../site/src/lib/follow-links';

test('news grouping is one hop in both directions, including multi-year coverage',()=>{
  const stories=reports.map(n=>({
    id:n.id,author:source(n.source).author,title:n.title.en,meta:metadata(n),pending:false,
    links:relatedEvents(n).map(e=>({id:e.id,on:e.on,title:e.title.en,text:metadata(n,e).text})),
  }));
  const params=new URLSearchParams();
  const {groups,count}=byEvent([...stories,stories[0]],params);
  expect(count).toBe(196);
  expect(stories.filter(s=>s.links.length>1)).toHaveLength(21);
  expect(groups).toHaveLength(212);
  expect(groups.filter(g=>g.stories.size===2)).toHaveLength(6);
  expect(groups.flatMap(g=>[...g.stories.keys()])).toHaveLength(218);
  for (const group of groups) {
    const direct=reports.filter(r=>r.events.includes(group.event.id)).map(r=>r.id);
    expect([...group.stories.keys()]).toEqual(direct);
  }
  const oldest=byEvent(stories,new URLSearchParams({order:'oldest'})).groups;
  expect(oldest.map(g=>g.event.on)).toEqual(groups.map(g=>g.event.on).reverse());
  for (const group of oldest.filter(g=>g.stories.size>1)) {
    const dates=[...group.stories.values()].map(s=>source(reports.find(r=>r.id===s.id)!.source).published??'');
    expect(dates).toEqual([...dates].sort().reverse());
  }
  const year=(year:string)=>byEvent(stories,new URLSearchParams({year,yearBasis:'event'})).groups
    .filter(g=>g.stories.has('librelane-news')).map(g=>g.event.id);
  expect(year('2024')).toEqual(['openlane2-preview']);
  expect(year('2025')).toEqual(['librelane-announcement']);
  expect(byEvent(stories,new URLSearchParams({year:'2024',topic:'community',yearBasis:'event'}))
    .groups.some(g=>g.stories.has('librelane-news'))).toBe(false);
});

test('guides use edition records and disappear independently on withdrawal',()=>{
  for (const lang of ['zh','en'] as const) {
    const paths=trails(archive.events,lang);
    expect(paths.map(p=>p.id)).toEqual(['origins','community','china']);
    expect(paths[0].stops.map(e=>e.on)).toEqual(['1999','1999-10','2010-05-18','2020-06-30','2020-11-12','2022-08-17','2022-09-01']);
    for(const p of paths) {
      const active=trails(archive.events.filter(e=>e.id!==p.stops[1].id),lang);
      expect(active.map(a=>a.id)).toEqual(paths.filter(a=>a!==p).map(a=>a.id));
    }
  }
});

test('explicit rules keep project/topic pairs intact and fail closed for withdrawn or extra conditions',()=>{
  const read=(s:string)=>readOffer(new URLSearchParams(s),['tiny-platform'],['fabrication']);
  expect(read('project=tiny-platform&topic=fabrication')).toEqual({project:'tiny-platform',topic:'fabrication'});
  for (const q of ['project=ics55','project=missing&topic=fabrication','project=&topic=fabrication',
    'topic=fabrication&topic=fabrication','topic=fabrication&uses=yosys','project=tiny-platform&topic=pdk'])
    expect(read(q)).toBeNull();
  for (const id of ['risc-v','ics55','ecos','riscv-start'])
    expect(suggestions(archive,[id],'zh')).toEqual([]);
  expect(offers(archive.entities,archive.events.filter(e=>e.shuttle==='tt02'),'zh')).toHaveLength(2);
});
