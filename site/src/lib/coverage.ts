import { classify,readWindow } from './news-window';
import { matches, type FilterRow } from './browse';
import { href } from './i18n';
import type { Language } from '../../../schemas/archive';

export type Occurrence = { id:string; on:string; end?:string; title:string; text:string };
type Story = { id:string; title:string; author:string; date?:string; pending:boolean; meta:FilterRow; links:Occurrence[] };

export function byEvent(stories:Story[], params:URLSearchParams) {
  const groups = new Map<string,{event:Occurrence; stories:Map<string,Story>}>();
  const ids = new Set<string>();
  const dates=new Set<string>();
  const omitted=new Map<string,{id:string; title:string; date?:string; event:boolean}>();
  const range=readWindow(params);
  const events=params.get('yearBasis')==='event';
  const filters=new URLSearchParams(params);
  filters.delete('period');
  filters.delete('until');
  for (const story of stories) {
    story.links.forEach((event,i) => {
      // One original report, one specific event and that event's own filters.
      const facet = story.meta.facets[i];
      if (!facet || range===false || !matches({kind:'',text:event.text,facets:[facet]},filters))return;
      if(range){
        const date=events?event.on:story.date;
        if(date)dates.add(date);
        const position=classify(date,range);
        if(position==='uncertain'||position==='undated'){
          const item=events?event:story;
          omitted.set(item.id,{id:item.id,title:item.title,date,event:events});
        }
        if(position!=='in')return;
      }
      if (!groups.has(event.id)) groups.set(event.id,{event,stories:new Map()});
      groups.get(event.id)!.stories.set(story.id,story);
      ids.add(story.id);
    });
  }
  const order = params.get('order')==='oldest' ? 1 : -1;
  return {ids,dates,omitted,count:ids.size, groups:[...groups.values()].sort((a,b)=>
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
  const render=(params:URLSearchParams,selection?:ReturnType<typeof byEvent>)=>{
    const multi=root.querySelector<HTMLElement>('.group-count')!;
    multi.hidden=true;
    area.replaceChildren();
    area.hidden = true;
    if (params.get('view')!=='events') return;
    const { count,groups } = selection??byEvent(stories,params);
    for (const {event,stories:children} of groups) {
      const block = document.createElement('section');
      block.dataset.coverage = event.id;
      const heading = document.createElement('h2');
      const entry = link('events/'+event.id,event.title+' ↗');
      entry.id = 'entry-coverage-'+event.id;
      const label = document.createElement('span');
      label.textContent = (({ zh: '事件 · ', 'zh-tw': '事件 · ', en: 'Event · ', ja: '出来事 · ' })[lang])+event.on+(event.end?' – '+event.end:'');
      heading.append(label,entry);
      const list = document.createElement('ul');
      // Keep publication order within each group, with undated articles last.
      for (const story of children.values()) {
        const li = document.createElement('li');
        const date = document.createElement('span');
        date.textContent = (story.date ? (({ zh: '报道 · ', 'zh-tw': '報導 · ', en: 'Published · ', ja: '記事 · ' })[lang])+story.date : (({ zh: '报道日期未知', 'zh-tw': '報導日期未知', en: 'Undated report', ja: '記事の公開日不明' })[lang]))+
          ' · '+story.author+(story.pending ? (({ zh: ' · 待核实', 'zh-tw': ' · 待核實', en: ' · Pending', ja: ' · 未確認' })[lang]):'');
        li.append(date,link('news/'+story.id,story.title));
        list.append(li);
      }
      block.append(heading,list);
      area.append(block);
    }
    area.hidden = !groups.length;
    multi.querySelector('b')!.textContent=String(groups.filter(group=>group.stories.size>1).length);
    multi.hidden=!groups.length;
    return lang === 'ja' ? groups.length+'件の出来事 · 記事'+count+'件（重複を除く）' : zh ? groups.length+(lang === 'zh-tw' ? ' 個事件 · ' : ' 个事件 · ')+count+(lang === 'zh-tw' ? ' 篇報導（去重）' : ' 篇报道（去重）') :
      groups.length+(groups.length===1?' event · ':' events · ')+count+(count===1?' distinct report':' distinct reports');
  };
  return {render,select:(params:URLSearchParams)=>byEvent(stories,params)};
}
