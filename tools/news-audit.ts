import {parseArgs} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Archive} from '../schemas/archive';
import {history,replay} from './editorial/history';
import {digest} from './editorial/batch';
import {calendarWindow,classify,type NewsPeriod} from '../site/src/lib/news-window';

const unique=(ids:string[])=>[...new Set(ids)].sort();
const byId=(a:{id:string},b:{id:string})=>a.id.localeCompare(b.id,'en');
const fixtures:[NewsPeriod,string][]=[
  ['day','2026-12-22'],['week','2026-12-24'],['month','2026-12-31'],['week','2026-12-31'],
];

export function newsAudit(data:Archive) {
  const sources=new Map(data.sources.map(s=>[s.id,s]));
  const linked=new Map(data.events.map(e=>[e.id,[] as string[]]));
  const reports=data.news.map(({id,source,events})=>{
    const ref=sources.get(source);
    if(!ref || !events.length || new Set(events).size!==events.length)throw Error('Invalid report '+id);
    for(const event of events){
      const bucket=linked.get(event);
      if(!bucket)throw Error('Unknown event '+event);
      bucket.push(id);
    }
    const published=ref.published??null;
    const precision=!published?'undated':published.length===4?'year':published.length===7?'month':'day';
    return {id,source,published,precision,events:unique(events),grade:ref.grade,verification:ref.verification,url:ref.url};
  }).sort(byId);
  if(unique(reports.map(r=>r.id)).length!==reports.length)throw Error('Duplicate report');
  const events=data.events.map(({id,on,end})=>({id,on,end:end??null,reports:linked.get(id)!.sort()})).sort(byId);
  const daily=reports.filter(r=>r.precision==='day').map(r=>r.published!);
  const days=unique(daily);
  const windows=fixtures.map(([period,until])=>{
    const range=calendarWindow(period,until);
    const rows=reports.filter(r=>classify(r.published??undefined,range)==='in');
    return {...range,reports:rows.map(r=>r.id),relatedEvents:unique(rows.flatMap(r=>r.events)),
      started:events.filter(e=>classify(e.on,range)==='in').map(e=>e.id),
      uncertainStarts:events.filter(e=>classify(e.on,range)==='uncertain').map(e=>e.id)};
  });
  const counts={
    reports:reports.length,sources:unique(reports.map(r=>r.source)).length,
    edges:reports.reduce((n,r)=>n+r.events.length,0),multiEvent:reports.filter(r=>r.events.length>1).length,
    events:events.length,covered:events.filter(e=>e.reports.length>0).length,
    multiReport:events.filter(e=>e.reports.length>1).length,withoutReport:events.filter(e=>!e.reports.length).length,
    precision:Object.fromEntries(['day','month','year','undated'].map(k=>[k,reports.filter(r=>r.precision===k).length])),
    days:days.length,singleReportDays:days.filter(d=>daily.indexOf(d)===daily.lastIndexOf(d)).length,
    latest:days.at(-1)??null,
  };
  return {counts,windows,exceptions:reports.filter(r=>r.precision!=='day').map(r=>r.id),
    multiReportEvents:events.filter(e=>e.reports.length>1).map(e=>e.id),reports,events};
}

export function signedNews(revision:number) {
  const log=history('.').slice(0,revision);
  if(!Number.isSafeInteger(revision)||revision<1||log.length!==revision)throw Error('Unavailable edition');
  const edition=replay(log);
  const result=newsAudit(edition.data);
  return {revision,historyId:edition.last!.id,inventoryDigest:digest(result),...result};
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {values}=parseArgs({options:{history:{type:'string',default:'112'}}});
  process.stdout.write(JSON.stringify(signedNews(Number(values.history)),null,2)+'\n');
}
