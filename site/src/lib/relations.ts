import type { Archive, Language } from '../../../schemas/archive';
import { tapeoutSummary } from '../../../tools/tapeouts';
import { evidenceIndex, reverseIndex } from './evidence';

export function relations(data: Archive, revision: number) {
  const index=evidenceIndex(data,revision);
  const cases=index.cases.map(({event,version,edges})=>({
    eventId:event.id, subject:event.entity, version, on:event.on, end:event.end,
    shuttle:event.shuttle, summary:event.summary, sources:event.sources,
    edges:edges.map(({target,relation,citations})=>({target,relation,sources:citations.map(s=>s.id)})),
  }));
  const runs=[...index.runs.values()].map(({run,dates,metric,events})=>({
    run,dates,metric,
    // Every non-call date in dates must resolve to an event and its evidence.
    events:events.filter(e=>e.kind!=='plan').map(({id,kind,on,end,sources})=>({id,kind,on,end,sources})),
  }));
  const refs=new Set([
    ...cases.flatMap(c=>c.sources),
    ...runs.flatMap(({run,metric,events})=>[...run.sources,...(metric?.sources??[]),...events.flatMap(e=>e.sources)]),
  ]);
  const sources=data.sources.filter(s=>refs.has(s.id)).map(({id,url,grade,name,published})=>({id,url,grade,name,published}));
  if (sources.length!==refs.size) throw Error('Missing relationship evidence');
  return {revision,cases,runs,sources};
}

export type Relations=ReturnType<typeof relations>;

export function queries(index:Relations) {
  const bySource=new Map(index.sources.map(s=>[s.id,s]));
  const lookup=reverseIndex(index.cases);
  const byId=new Map(index.runs.map(r=>[r.run.id,r]));
  const citation=(ids:string[],lang:Language)=>[...new Set(ids)].map(id=>{
    const {name,...s}=bySource.get(id)!;
    return {...s,title:name[lang]};
  });
  function findCases(targets:string[],lang:Language) {
    return lookup.matching(targets).map(({summary,edges,...item})=>({
      ...item,summary:summary[lang],edges,
      evidence:citation(item.sources,lang),
    }));
  }
  function compareRuns(ids:string[],lang:Language) {
    const selected=[...new Set(ids)].map(id=>{
      const item=byId.get(id);
      if (!item) throw Error('Shuttle unavailable in this edition');
      return item;
    });
    if (selected.length<2 || selected.length>3) throw Error('Choose two or three distinct shuttles');
    const {measured,submissions}=tapeoutSummary(selected);
    return {measured,submissions,
      note:({ zh: '仅统计有投稿指标的批次。阶段日期是证据上界，未列阶段未知。', 'zh-tw': '僅統計有投稿指標的批次。依現有證據，最遲在所列日期已達到該階段，未列出的階段仍待查證。', en: 'Only runs with recorded submission counts contribute to the total. The dates show when each milestone had been reached. Other stages remain unconfirmed.', ja: '応募数の記録があるシャトルのみを集計しています。各段階の日付は、その時点までに到達したことを確認できる日です。記載のない段階は未確認です。' })[lang],
      items:selected.map(({run,metric,events})=>({
        id:run.id,name:run.name,status:run.status,host:run.parent??null,
        process:run.process??null,processSource:run.processSource??null,call:run.call??null,events,
        window:events.filter(e=>e.kind==='opening'||e.kind==='deadline'),
        metric:metric??null,progress:(run.progress??[]).map(({note,...s})=>({...s,note:note[lang]})),
        sources:run.sources,evidence:citation([...run.sources,...(metric?.sources??[]),...events.flatMap(e=>e.sources)],lang),
      })),
    };
  }
  return {findCases,compareRuns};
}
