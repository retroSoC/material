import type {Archive,Language} from '../../../schemas/archive';
import {calendarWindow,classify,type NewsPeriod} from './news-window';

type NewsData=Pick<Archive,'news'|'events'|'sources'>;
export const firstNewsIndex=116;

export function reportIndex(data:NewsData){
  const dates=new Map(data.sources.map(s=>[s.id,s.published]));
  const linked=new Map(data.events.map(e=>[e.id,[] as string[]]));
  const reports=data.news.map(n=>{
    if(!dates.has(n.source))throw Error('Missing publication source');
    for(const id of n.events){
      const list=linked.get(id);
      if(!list||list.includes(n.id))throw Error('Invalid event link');
      list.push(n.id);
    }
    return {id:n.id,source:n.source,published:dates.get(n.source)??null,events:n.events,coverage:n.coverage??[]};
  });
  const events=data.events.map(e=>({id:e.id,on:e.on,reports:linked.get(e.id)!}));
  function byDate(rows:{id:string;date:string|null}[]){
    const dates=new Map<string,string[]>();
    for(const {id,date} of rows){
      const key=date??'undated';
      if(!dates.has(key))dates.set(key,[]);
      dates.get(key)!.push(id);
    }
    return Object.fromEntries([...dates].sort(([a],[b])=>a.localeCompare(b)));
  }
  return {reports,events,byPublication:byDate(reports.map(r=>({id:r.id,date:r.published}))),
    byStart:byDate(events.map(e=>({id:e.id,date:e.on})))};
}
export type ReportIndex=ReturnType<typeof reportIndex>;

export function newsWindow(index:ReportIndex,period:NewsPeriod,until:string,basis:'published'|'event'='published'){
  if(!['day','week','month'].includes(period)||!['event','published'].includes(basis))throw Error('Invalid window');
  const range=calendarWindow(period,until);
  const starts=new Set(index.events.filter(e=>classify(e.on,range)==='in').map(e=>e.id));
  const related=new Set<string>();
  const reports=index.reports.flatMap(r=>{
    if(basis==='published' && classify(r.published??undefined,range)!=='in')return [];
    const events=r.events.filter(id=>basis==='published'||starts.has(id));
    if(!events.length)return [];
    for(const id of events)related.add(id);
    return [{id:r.id,published:r.published,source:r.source,events}];
  }).sort((a,b)=>(b.published??'').localeCompare(a.published??''));
  return {...range,basis,reports,relatedEvents:[...related].sort(),started:[...starts].sort(),
    counts:{reports:reports.length,related:related.size,started:starts.size}};
}

export function reportsForEvent(index:ReportIndex,event:string,lang:Language){
  const group=index.events.find(e=>e.id===event);
  if(!group)throw Error('Unknown event in this edition');
  return index.reports.filter(r=>group.reports.includes(r.id)).map(r=>{
    const note=r.coverage.find(c=>c.event===event);
    return {id:r.id,source:r.source,published:r.published,
      role:note?.role??null,claim:note?.claim[lang]??null,limit:note?.limit[lang]??null};
  }).sort((a,b)=>(a.published??'9999').localeCompare(b.published??'9999')||a.id.localeCompare(b.id));
}

// An original-source update requires two distinct, ordered publication days.
// Record edits and repeated links to one report cannot manufacture updates.
export function followUps(index:ReportIndex){
  const reports=new Map(index.reports.map(r=>[r.id,r]));
  return index.events.flatMap(e=>{
    if(e.reports.length<2)return [];
    const dated=e.reports.map(id=>reports.get(id)!).filter(r=>r.published?.length===10)
      .sort((a,b)=>b.published!.localeCompare(a.published!));
    const latest=dated[0];
    const earlier=dated.find(r=>r.published!<latest.published!&&r.source!==latest.source);
    return earlier?[{event:e.id,report:latest.id,previous:earlier.id,published:latest.published!,since:earlier.published!}]:[];
  }).sort((a,b)=>b.published.localeCompare(a.published));
}
