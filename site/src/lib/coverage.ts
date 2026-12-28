import { matches, type FilterRow } from './browse';
import { href } from './i18n';
import type { Language } from '../../../schemas/archive';

export type Occurrence = { id:string; on:string; end?:string; title:string; text:string };
type Story = { id:string; title:string; author:string; date?:string; pending:boolean; meta:FilterRow; links:Occurrence[] };

export function byEvent(stories:Story[], params:URLSearchParams) {
  const groups = new Map<string,{event:Occurrence; stories:Map<string,Story>}>();
  const ids = new Set<string>();
  for (const story of stories) {
    story.links.forEach((event,i) => {
      // One original report, one specific event and that event's own filters.
      const facet = story.meta.facets[i];
      if (!facet || !matches({kind:'',text:event.text,facets:[facet]},params)) return;
      if (!groups.has(event.id)) groups.set(event.id,{event,stories:new Map()});
      groups.get(event.id)!.stories.set(story.id,story);
      ids.add(story.id);
    });
  }
  const order = params.get('order')==='oldest' ? 1 : -1;
  return { count:ids.size, groups:[...groups.values()].sort((a,b)=>
    order*a.event.on.localeCompare(b.event.on) || a.event.id.localeCompare(b.event.id)) };
}

export function setupCoverage(root:HTMLElement, entries:{node:HTMLElement;meta:FilterRow}[], lang:Language) {
  const area = root.querySelector<HTMLElement>('.coverage');
  if (!area) return;
  const stories:Story[] = entries.map(({node,meta})=>({
    ...JSON.parse(node.dataset.story!), id:node.dataset.entry!, date:node.dataset.date, meta,
  }));
  const zh = lang !== 'en';
  function link(path:string, text:string) {
    const a = document.createElement('a');
    a.href = href(lang,path);
    a.textContent = text;
    return a;
  }
  return (params:URLSearchParams)=>{
    const multi=root.querySelector<HTMLElement>('.group-count')!;
    multi.hidden=true;
    area.replaceChildren();
    area.hidden = true;
    if (params.get('view')!=='events') return;
    const { count,groups } = byEvent(stories,params);
    for (const {event,stories:children} of groups) {
      const block = document.createElement('section');
      block.dataset.coverage = event.id;
      const heading = document.createElement('h2');
      const entry = link('events/'+event.id,event.title+' ↗');
      entry.id = 'entry-coverage-'+event.id;
      const label = document.createElement('span');
      label.textContent = (zh?'事件 · ':'Event · ')+event.on+(event.end?' – '+event.end:'');
      heading.append(label,entry);
      const list = document.createElement('ul');
      // Keep publication order within each group, with undated articles last.
      for (const story of children.values()) {
        const li = document.createElement('li');
        const date = document.createElement('span');
        date.textContent = (story.date ? (lang === 'zh-tw' ? '報導 · ' : lang === 'zh' ? '报道 · ' : 'Published · ')+story.date : (lang === 'zh-tw' ? '報導日期未知' : lang === 'zh' ? '报道日期未知' : 'Undated report'))+
          ' · '+story.author+(story.pending ? (lang === 'zh-tw' ? ' · 待核實' : lang === 'zh' ? ' · 待核实' : ' · Pending'):'');
        li.append(date,link('news/'+story.id,story.title));
        list.append(li);
      }
      block.append(heading,list);
      area.append(block);
    }
    area.hidden = !groups.length;
    multi.querySelector('b')!.textContent=String(groups.filter(group=>group.stories.size>1).length);
    multi.hidden=!groups.length;
    return zh ? groups.length+(lang === 'zh-tw' ? ' 個事件 · ' : ' 个事件 · ')+count+(lang === 'zh-tw' ? ' 篇報導（去重）' : ' 篇报道（去重）') :
      groups.length+(groups.length===1?' event · ':' events · ')+count+(count===1?' distinct report':' distinct reports');
  };
}
