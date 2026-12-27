import {expect,test} from 'vitest';
import {history,replay} from '../tools/editorial/history';
import {baseline82,questions8,boundaries8} from './knowledge-phase8';
import {subjectIndex} from '../site/src/lib/subjects';
import {archive,subjects} from '../site/src/lib/catalog';
import {evidenceIndex} from '../site/src/lib/evidence';
import {listing} from '../site/src/lib/records';
import {listParams,matches} from '../site/src/lib/browse';

test('v82 fixed subjects, reports and documented uses stay distinct',()=>{
  const {data}=replay(history('.').slice(0,82));
  const index=subjectIndex(data,evidenceIndex(data,82));
  expect(index.size).toBe(184);
  for (const [id,expected] of Object.entries(baseline82)){
    const row=index.get(id)!;
    expect({...row,cases:row.cases.map(c=>c.event).sort()}).toEqual({id,...expected});
  }
  expect(questions8).toHaveLength(12);
  expect(boundaries8).toHaveLength(8);
  const partial={...data,sources:data.sources.filter(s=>s.id!=='basilisk-preprint')};
  const after=subjectIndex(partial,evidenceIndex(partial,83)).get('risc-v')!;
  expect(after.related).not.toContain('basilisk-release');
  expect(after.cases.map(c=>c.event)).not.toContain('basilisk-release');
  expect(after.reports).not.toContain('basilisk-paper-news');
},30000);

test('every entity has identical direct event and report sets on both screens',()=>{
  const events=listing('timeline','zh');
  const news=listing('news','en');
  for(const {id} of archive.entities){
    const row=subjects.get(id)!;
    for(const scope of ['primary','related','all'] as const){
      const ids=archive.events.filter(e=>scope==='primary'?e.entity===id:scope==='related'?
        e.entity!==id && e.related?.includes(id):e.entity===id||e.related?.includes(id)).map(e=>e.id).sort();
      if(scope!=='all')expect(row[scope]).toEqual(ids);
      const direct=new Set(ids);
      const reports=archive.news.filter(n=>n.events.some(e=>direct.has(e))).map(n=>n.id).sort();
      if(scope==='all') expect(row.reports).toEqual(reports);
      const params=listParams(new URLSearchParams({entity:id,scope}));
      const found=(rows:typeof events)=>rows.filter(r=>matches(r.meta,params)).map(r=>r.id).sort();
      expect(found(events)).toEqual(ids);
      expect(found(news)).toEqual(reports);
    }
    const wanted=archive.events.flatMap(e=>(e.technologyLinks??[]).filter(l=>l.target===id)
      .map(l=>[e.id,l.version,l.source].join('/')));
    expect(new Set(row.cases.flatMap(c=>c.sources.map(s=>[c.event,c.version,s].join('/'))))).toEqual(new Set(wanted));
  }
},30000);

test('invalid selections never broaden to all entries',()=>{
  const data=listing('news','zh');
  for(const q of ['entity=risc-v&project=yosys','entity=yosys&entity=yosys','scope=primary',
      'entity=&scope=all','entity=made-up','entity=risc-v&scope=unlisted','entity=%20','entity=risc-v&scope=all&scope=primary']){
    const p=listParams(new URLSearchParams(q));
    expect(data.some(r=>matches(r.meta,p)),q).toBe(false);
  }
  const p=new URLSearchParams('entity=openlane&scope=related&yearBasis=event&year=2024&topic=community');
  expect(matches(data.find(r=>r.id==='librelane-news')!.meta,p)).toBe(false);
});
