import { createHash } from 'node:crypto';
import type { Archive, EventDetail, Language, Milestone } from '../../../schemas/archive';
import { href } from './i18n';
import { fold } from './browse';
import { kinds, materials, units } from './program-labels';
import type { ProgramRow } from './program-search';

export type Session = { event:Milestone; detail:EventDetail };
type Identity = { name:string; actors:Set<string>; pending:Session[] };
const digest = (s:string) => createHash('sha256').update(s).digest('hex').slice(0,24);
const keyOf = (name:string) => name.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase();
export const nameKey = (name:string) => digest(keyOf(name));
export const anchor = (id:string) => 'session-'+id;
// A shared results event can describe designs from different projects.
export function primaryProject({event,detail}:Session) {
  if (detail.kind==='design') return detail.links?.find(l=>l.relation==='about')?.target??event.entity;
  return event.entity;
}
export function programIndex(data:Archive) {
  const items = new Map<string,Session>();
  const byEvent = new Map<string,Session[]>();
  const related = new Map<string,Session[]>();
  const children = new Map<string,Session[]>();
  const events = new Map(data.events.map(event=>[event.id,event]));
  const context = new Map<string,Set<string>>();
  for(const event of data.events)for(const link of event.programContext??[]) {
    for(const [from,to] of [[event.id,link.event],[link.event,event.id]]) {
      const set=context.get(from)??new Set<string>();
      set.add(to); context.set(from,set);
    }
  }
  const entities = new Map(data.entities.map(row=>[row.id,row]));
  const sources = new Map(data.sources.map(row=>[row.id,row]));
  const names = new Map<string,Identity>();
  const sessions = data.events.flatMap(event=>(event.details??[]).map(detail=>({event,detail})))
    .sort((a,b)=>a.detail.on.localeCompare(b.detail.on) ||
      (a.detail.start??'').localeCompare(b.detail.start??'') || a.detail.id.localeCompare(b.detail.id));
  function add(index:Map<string,Session[]>,id:string,item:Session) {
    const list = index.get(id) ?? [];
    list.push(item);
    index.set(id,list);
  }
  for (const item of sessions) {
    const {event,detail}=item;
    if (items.has(detail.id)) throw Error('Duplicate detail '+detail.id);
    items.set(detail.id,item);
    add(byEvent,event.id,item);
    if(detail.partOf)add(children,detail.partOf,item);
    for(const link of detail.relatedEvents??[])add(related,link.event,item);
    const targets = new Set([primaryProject(item),...(detail.links??[]).map(link=>link.target)]);
    for (const credit of detail.credits??[]) {
      const key=nameKey(credit.name);
      const entry:Identity = names.get(key) ?? {name:credit.name,actors:new Set(),pending:[]};
      if (credit.actor) {targets.add(credit.actor);entry.actors.add(credit.actor);}
      else if (!entry.pending.includes(item)) entry.pending.push(item);
      names.set(key,entry);
    }
    for (const target of targets) add(related,target,item);
  }
  // Same spelling is a navigation hint only. Never infer an event credit from a name.
  const relevantNames = new Set([...names.keys(), ...data.entities.filter(e=>related.has(e.id)).flatMap(e=>Object.values(e.name).map(nameKey))]);
  for (const entity of data.entities) {
    for (const name of new Set(Object.values(entity.name))) {
      const key=nameKey(name);
      if (!relevantNames.has(key)) continue;
      const entry:Identity=names.get(key)??{name,actors:new Set(),pending:[]};
      entry.actors.add(entity.id);
      names.set(key,entry);
    }
  }
  for (const [key,row] of names) if (!row.pending.length && row.actors.size<2) names.delete(key);
  const paths = [...items.keys()].map(id=>'details/'+id+'/');
  for (const key of names.keys()) paths.push('names/'+key+'/');
  if (items.size) paths.push('program/');
  return {items,byEvent,related,names,entities,sources,paths,events,context,children};
}
export type ProgramIndex = ReturnType<typeof programIndex>;

export function programRows(index:ProgramIndex, lang:Language) {
  const terms=(values:string[])=>fold([...new Set(values)].join(' '));
  function entityTerms(id:string) {
    const obj=index.entities.get(id)!;
    // Wiki aliases can describe other work by this person. A talk may only
    // match names and facts actually attached to this occurrence.
    return [id,...Object.values(obj.name)];
  }
  return [...index.items.values()].sort((a,b)=>b.detail.on.localeCompare(a.detail.on) || (a.detail.start??'').localeCompare(b.detail.start??'')).map(({event,detail:d}):ProgramRow=>{
    const credits=d.credits??[],links=d.links??[],resources=d.resources??[];
    const primary=primaryProject({event,detail:d});
    const series=index.entities.get(primary)!;
    const people=links.filter(l=>index.entities.get(l.target)!.kind==='person');
    const project=links.filter(l=>!['organization','person'].includes(index.entities.get(l.target)!.kind));
    const org=links.filter(l=>index.entities.get(l.target)!.kind==='organization');
    const names=credits.map(c=>c.name);
    const affiliations=credits.flatMap(c=>c.affiliation?[c.affiliation]:[]);
    const kind=kinds[d.kind][lang];
    const caption=[series.name[lang],d.on,names.join(', ')].filter(Boolean).join(' · ');
    return {id:d.id,event:event.id,title:d.title[lang],kind,on:d.on,time:d.start??'',caption,
      facets:{edition:[event.id],year:[d.on.slice(0,4)],person:[...credits.flatMap(c=>c.actor?[c.actor]:[]),...people.map(l=>l.target)],
        org:[...affiliations,...org.map(l=>l.target)],project:project.map(l=>l.target),resource:resources.map(r=>r.kind)},
      fields:{
        title:terms([d.id,d.originalTitle,...Object.values(d.title),...Object.values(kinds[d.kind])]),
        person:terms([...names,...people.flatMap(l=>entityTerms(l.target)),...credits.flatMap(c=>c.actor?entityTerms(c.actor):[])]),
        edition:terms([event.id,d.on,d.on.slice(0,4),...Object.values(event.title),...entityTerms(primary)]),
        org:terms([...affiliations,...org.flatMap(l=>entityTerms(l.target))]),
        project:terms(project.flatMap(l=>entityTerms(l.target))),
        technical:terms([d.section??'',...Object.values(d.technical??{})]),
        summary:terms([...Object.values(d.summary??{}),...(d.counts??[]).flatMap(c=>[String(c.value),...Object.values(units[c.unit])])]),
        resource:terms(resources.flatMap(r=>[r.kind,...Object.values(materials[r.kind])])),
      }};
  });
}

// Limit each immutable shard to a single event and year. The hash pins its
// language and contents even when an old page survives a deployment.
export function shards(rows:ProgramRow[], lang:Language, revision:number) {
  const chunks = [];
  for (const group of Map.groupBy(rows,r=>r.event+'/'+r.on.slice(0,4)).values()) {
    for (let i=0;i<group.length;i+=48) {
      const part=group.slice(i,i+48);
      const key=digest(JSON.stringify([lang,revision,part]));
      chunks.push({key,year:part[0].on.slice(0,4),event:part[0].event,
        url:href(lang)+'program-index/'+key+'.json',rows:part});
    }
  }
  return chunks;
}
