import type { Archive, Language, Milestone, Project } from '../../../schemas/archive';
import { href, topicNames } from './i18n';
import { ruleKey, type Rule } from './follows';

export type ReadingLink = { path:string; label:string; kind:'preview'|'selection' };

// A link is an offer to follow one explicit project or one project/topic pair.
// Keep non-project participants as record links and never split a conjunction.
export function offers(entities:Project[], events:Milestone[], lang:Language, project?:string):ReadingLink[] {
  const candidates = new Map<string,ReadingLink>();
  function add(id:string, topics:Milestone['topics']) {
    const item=entities.find(p=>p.id===id && p.kind==='project');
    if (!item) return;
    for (const topic of topics?.length ? topics : [''] as const) {
      const params=new URLSearchParams({project:id});
      if (topic) params.set('topic',topic);
      const label=item.name[lang]+(topic?' · '+topicNames[topic][lang]:'');
      candidates.set(ruleKey({project:id,topic}),{
        kind:'preview',path:href(lang,'resources')+'?'+params+'#following',label,
      });
    }
  }
  if (project) add(project,[]);
  for (const event of events) add(event.entity,event.topics);
  return [...candidates.values()];
}

export function suggestions(data:Archive, ids:string[], lang:Language):ReadingLink[] {
  const rows=data.events.filter(e=>ids.includes(e.id));
  const articles=data.news.filter(n=>ids.includes(n.id));
  const runs=new Set([
    ...data.metrics.filter(m=>ids.includes(m.id)).map(m=>m.shuttle),
    ...data.tapeouts.filter(t=>ids.includes(t.id)).map(t=>t.id),
  ]);
  if (ids.length===1 && data.entities.some(p=>p.id===ids[0]))
    return offers(data.entities,[],lang,ids[0]);
  const events=data.events.filter(e=>rows.includes(e) || articles.some(n=>n.events.includes(e.id)) ||
    (e.shuttle && runs.has(e.shuttle)));
  if (!events.length || new Set(events.map(e=>e.entity)).size!==1) return [];
  // With several claims, offer only combinations shared by every linked event.
  const topics=events[0].topics?.filter(t=>events.every(e=>e.topics?.includes(t)));
  if (!topics?.length && events.some(e=>e.topics?.length)) return [];
  return offers(data.entities,[{...events[0],topics}],lang);
}

export function readOffer(params:URLSearchParams, projects:string[], topics:string[]):Rule|null|undefined {
  if (!params.size) return undefined;
  const read=(key:string, allowed:string[])=>{
    if (!params.has(key)) return '';
    const value=params.get(key)!;
    return params.getAll(key).length===1 && value && allowed.includes(value) ? value : null;
  };
  const project=read('project',projects);
  const topic=read('topic',topics);
  if ([...params.keys()].some(k=>!['project','topic'].includes(k)) ||
    project===null || topic===null || (!project && !topic)) return null;
  return {project,topic};
}
