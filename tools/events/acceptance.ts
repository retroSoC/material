import assert from 'node:assert/strict';
import {languages,type Archive,type EventDetail} from '../../schemas/archive';
import {nameKey,programIndex} from '../../site/src/lib/programs';
import {programGraph,readingPaths} from '../../site/src/lib/program-graph';
import type {Snapshot} from '../editorial/batch';
import {auditPrograms,readPrograms,readSessions} from './audit';
import {trace,traceCatalog} from './trace';

// Independent sample inventory, separated by source and unit. The public project
// directory does not assign 22 teams to 22 project IDs or identify 54 submissions.
const samples={
  'ecos-first-results':['ysyx-8-c1','ysyx-8-c2','ysyx-8-c3','ecos-t1','ecos-t2'].map(s=>'first-run-'+s),
  'yosys-thesis':['yosys-bachelor-2013'],
  'librelane-3':['librelane-30-chip'],
  'cmu-course':['cmu-fall-workshop','cmu-spring-course','cmu-lab-2','cmu-lab-5','cmu-lab-6'],
  'chipathon-2022':['chipathon-2022-counts','chipathon-cubesat-converter',
    ...[851,855,872,873,874,879,881,882,883,888,889,904,916,920,922,923,928,933,935,939,945,951]
      .map(n=>'chipathon-2022-'+n)],
};
const multilingual=(text?:EventDetail['title'])=>languages.every(l=>text?.[l]?.trim());
const kinds=['video','slides','paper','code','documentation'] as const;

function summarize(rows:EventDetail[]) {
  const complete=(row:EventDetail)=>multilingual(row.title) && multilingual(row.summary) && !!row.summaryEvidence;
  const technical=(row:EventDetail)=>multilingual(row.technical) && !!row.technicalEvidence;
  const credits=rows.flatMap(d=>d.credits??[]);
  const links=rows.flatMap(d=>d.links??[]);
  const objects=new Set([...links.map(l=>l.target),...credits.flatMap(c=>c.actor?[c.actor]:[])]);
  const resources=Object.fromEntries(kinds.map(kind=>{
    const files=rows.map(d=>d.resources?.filter(r=>r.kind===kind)??[]);
    const assets=files.flat();
    return [kind,{
      entries:files.filter(a=>a.length).length,missing:files.filter(a=>!a.length).length,
      files:assets.length,reachable:assets.filter(a=>a.availability==='reachable').length,
      unavailable:assets.filter(a=>a.availability==='unavailable').length,
      unchecked:assets.filter(a=>!a.availability||a.availability==='unknown').length,
    }];
  }));
  return {entries:rows.length,abstracts:rows.filter(complete).length,
    withTechnical:rows.filter(row=>complete(row)&&technical(row)).length,
    withReachableMaterial:rows.filter(d=>d.resources?.some(r=>r.availability==='reachable')).length,
    recorded:rows.filter(d=>d.resources?.some(r=>r.recording)).length,
    credits:credits.length,pending:credits.filter(c=>!c.actor).length,links:links.length,objects:objects.size,resources};
}

export function acceptance(data:Archive,wiki:Snapshot['wiki']) {
  const index=programIndex(data);
  const programs=readPrograms(),groups=readSessions(programs);
  const reports=auditPrograms(data,programs,groups);
  const fsic=reports.flatMap(r=>r.matched);
  const editions=reports.map((report,i)=>{
    const {year,matched,todo,listed,nested,logistics}=report;
    assert.deepEqual(todo,[],year+' unaccounted entries: '+todo.join(', '));
    const expected=listed+nested-logistics.length;
    assert.equal(matched.length,expected);
    const p=programs[i];
    const agenda=[...p.items,...groups.filter(g=>p.items.some(s=>s.id===g.parent)).flatMap(g=>g.items)];
    const comparison=agenda.map(s=>({
      id:s.id,on:s.on,title:s.title,credit:s.credit,kind:s.kind,
      disposition:s.kind==='logistics'?'logistics':index.items.get(s.id)!.detail.status,
    }));
    return {year,expected,listed,nested,excluded:logistics.length,consulted:p.consulted,url:p.url,
      revision:p.revision,comparison,overlaps:report.overlaps,
      ...summarize(matched.map(id=>index.items.get(id)!.detail))};
  });
  const sampleGroups=Object.entries(samples).map(([event,expected])=>{
    const rows=index.byEvent.get(event)?.map(s=>s.detail)??[];
    assert.deepEqual(rows.map(r=>r.id).sort(),[...expected].sort(),'Check sample inventory '+event);
    return {event,expected, ...summarize(rows)};
  });
  const all=[...fsic,...Object.values(samples).flat()];
  assert.equal(new Set(all).size,all.length);
  const direct=new Map<string,string[]>();
  const records=all.map(id=>{
    const {detail:d,event}=index.items.get(id)!;
    const credits=d.credits??[],links=d.links??[];
    assert(multilingual(d.title)&&multilingual(d.summary)&&d.summaryEvidence,id+' lacks a cited translation');
    for(const c of credits) if (!c.actor) {
      assert(index.names.get(nameKey(c.name))?.pending.some(s=>s.detail.id===id),'Missing disambiguation '+id);
    }
    const ids=new Set([...credits.flatMap(c=>c.actor?[c.actor]:[]),...links.map(l=>l.target)]);
    for(const key of ids) {
      assert(multilingual(wiki[key]),'Missing wiki translation '+key);
      assert.equal(index.related.get(key)?.filter(s=>s.detail.id===id).length,1,'Missing or duplicate backlink '+key);
      const origins=direct.get(key)??[];
      origins.push(id);
      direct.set(key,origins);
    }
    const source=index.sources.get(d.evidence.source)!;
    const assets=d.resources??[];
    return {id,event:event.id,on:d.on,kind:d.kind,status:d.status,originalTitle:d.originalTitle,
      evidence:d.evidence,source:source.url,consulted:source.consulted??assets.find(a=>a.evidence.source===source.id)?.checkedOn,
      summary:d.summaryEvidence,technical:d.technicalEvidence,limits:d.limitations?.en,
      credits,links,counts:d.counts,context:d.relatedEvents,
      materials:assets.map(r=>({kind:r.kind,url:r.url,checked:r.checkedOn,status:r.availability??'unknown',evidence:r.evidence})),
      gaps:{technical:!d.technical,missing:kinds.filter(k=>!assets.some(a=>a.kind===k)),
        unresolved:credits.filter(c=>!c.actor).map(c=>c.name)}};
  });
  const rows=all.map(id=>index.items.get(id)!.detail);
  const conference=rows.slice(0,fsic.length);
  const breakdown=(group:EventDetail[])=>[...Map.groupBy(group,d=>d.on.slice(0,4)+'/'+d.kind)]
    .sort(([a],[b])=>a.localeCompare(b)).map(([key,list])=>({key,...summarize(list)}));
  const paths=readingPaths(programGraph(index));
  assert.equal(paths.length,2,'Incomplete reading paths');
  const catalog=traceCatalog(data);
  const {report}=trace(catalog);
  const next=trace(catalog,{},report);
  assert.equal(next.expanded.length,0);
  assert.deepEqual(next.report,report);
  for (const edge of paths.flatMap(p=>p.path)) {
    assert(report.visited[edge.from] && report.visited[edge.to],'Unreachable path '+edge.record);
  }
  return {editions,fsic:summarize(conference),byYearAndKind:breakdown(conference),
    subprograms:groups.map(({parent,url,consulted,locator})=>({parent,url,consulted,locator})),
    sampleGroups,samples:summarize(rows.slice(fsic.length)),sampleByYearAndKind:breakdown(rows.slice(fsic.length)),
    records,objects:[...direct].map(([id,origins])=>({id,kind:index.entities.get(id)!.kind,origins})),
    paths,trace:{roots:report.roots,depth:report.depth,records:report.records.length,edges:report.edges.length,
      pending:report.pending.map(r=>r.id),questions:report.records.filter(r=>r.questions.length).map(r=>r.id)}};
}
