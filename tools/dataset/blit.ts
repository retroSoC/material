import type {Archive,Language} from '../../schemas/archive';
import {evidencePin,type Issue} from '../../site/src/lib/insights';

// Export plain text only. The caller pins the local public edition before
// selecting an issue. Never read the intake queue or post to another service.
export function blitBrief(data:Archive & {revision:number},issue:Issue,lang:Language){
  if(evidencePin(data,issue)!==issue.pin)throw Error('Stale evidence');
  const t=(zh:string,tw:string,en:string,ja:string)=>({zh,'zh-tw':tw,en,ja})[lang];
  const lines=[t('Blit 选题草稿','Blit 選題草稿','Blit editorial draft','Blit 題材候補')+' · v'+data.revision+' · '+issue.id,
    issue.title[lang],issue.period+' · '+issue.until,issue.selection?.[lang]??issue.intro[lang]];
  for(const part of issue.sections){
    const event=data.events.find(e=>e.id===part.event)!;
    lines.push('',part.heading[lang],part.body[lang],
      t('事件','事件','Event','出来事')+' · '+event.id+' · '+event.on);
    if(part.news){
      const report=data.news.find(n=>n.id===part.news)!;
      const origin=data.sources.find(s=>s.id===report.source)!;
      lines.push(t('报道','報導','Report','記事')+' · '+report.id+' · '+(origin.published??'—')+' · '+report.title[lang]);
      const scope=report.coverage?.find(c=>c.event===event.id);
      if(scope)lines.push(scope.claim[lang],scope.limit[lang]);
    }
    for(const id of part.sources){
      const ref=data.sources.find(s=>s.id===id)!;
      lines.push([ref.grade,id,ref.author,ref.url].join(' · '));
    }
  }
  return lines.join('\n')+'\n';
}
