import type { Archive, Language, Milestone } from '../../../schemas/archive';

import { involves, scopes, type Scope } from './subjects';

export type LegacyRule = { project:string; topic:string };
export type Rule = LegacyRule | {entity:string;scope:Scope} | {uses:string[]};
export type CaseLink={event:string;version:string;targets:string[]};
export type Item = {
  id: string; path: string; title: string; date: string; hash: string;
  eventIds: string[]; conditions: { projects: string[]; topics: string[]; cases?:CaseLink[] }[];
};
export type Seen = Record<string, string>;
export type Updates = { added: string[]; corrected: string[]; withdrawn: string[] };
export type Baseline = { revision: number; seen: Seen; updates: Updates };

export function feedItems(data: Archive, lang: Language, hash: (value: unknown) => string): Item[] {
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = new Map(data.events.map((e) => [e.id, e]));
  const covered = new Set(data.news.flatMap((n) => n.events));
  const entities=new Set(data.entities.map(e=>e.id));
  const condition = (e: Milestone) => {
    const groups = new Map<string,Set<string>>();
    for(const link of e.technologyLinks??[]) {
      if (!entities.has(link.target) || !e.sources.includes(link.source) ||
        sources.get(link.source)?.verification!=='checked') continue;
      if(!groups.has(link.version)) groups.set(link.version,new Set());
      groups.get(link.version)!.add(link.target);
    }
    return { projects:[e.entity,...(e.related??[])], topics:e.topics??[],
      cases:[...groups].map(([version,ids])=>({event:e.id,version,targets:[...ids]})) };
  };
  function make(row: Milestone | Archive['news'][number], related: Milestone[]) {
    const report = 'source' in row;
    const ids = new Set([...related.flatMap((e) => e.sources), ...(report ? [row.source] : [])]);
    const evidence = [...ids].map((id) => sources.get(id));
    return {
      id: row.id, path: report ? 'news' : 'events', title: row.title[lang],
      date: report ? sources.get(row.source)?.published ?? '' : row.on,
      hash: hash([row, related, evidence]), eventIds: related.map((e) => e.id), conditions: related.map(condition),
    };
  }
  // A report and its related events are one notification, even across several rules.
  return [
    ...data.news.map((n) => make(n, n.events.map((id) => events.get(id)!))),
    ...data.events.filter((e) => !covered.has(e.id)).map((e) => make(e, [e])),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export function matches(item: Item, rules: Rule[]) {
  return rules.some(r=>item.conditions.some(c=>{
    if ('entity' in r) return involves(c.projects[0],c.projects,r.entity,r.scope);
    if ('uses' in r) return r.uses.length>0 && c.cases?.some(v=>r.uses.every(t=>v.targets.includes(t)));
    return (!r.project || c.projects.includes(r.project)) && (!r.topic || c.topics.includes(r.topic));
  }));
}

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const ruleKey = (r:Rule) => 'entity' in r ? 'entity:'+r.entity+'/'+r.scope :
  'uses' in r ? 'uses:'+r.uses.slice().sort().join(',') : r.project+'/'+r.topic;

export function caseCount(items:Item[],targets:string[]) {
  const cases=new Set<string>();
  for(const item of items) for(const c of item.conditions) for(const v of c.cases??[])
    if(targets.length && targets.every(id=>v.targets.includes(id))) cases.add(v.event+'/'+v.version);
  return cases.size;
}

const validId=(value:unknown):value is string=>typeof value==='string' && value.length<=120 && slug.test(value);
export function parseRules(input: unknown): Rule[] {
  if (!Array.isArray(input) || input.length > 60) throw new Error('Invalid list');
  const rules = new Map<string, Rule>();
  for (const row of input) {
    if (!row || typeof row!=='object' || Array.isArray(row)) throw Error('Invalid rule');
    if (Object.hasOwn(row,'entity')) {
      if(Object.keys(row).length!==2 || !validId(row.entity) || !scopes.includes(row.scope))
        throw Error('Invalid entity scope');
      rules.set(ruleKey(row),{entity:row.entity,scope:row.scope});
      continue;
    }
    if (Object.hasOwn(row,'uses')) {
      if(Object.keys(row).length!==1 || !Array.isArray(row.uses) || !row.uses.length || row.uses.length>12 ||
        !row.uses.every(validId) || new Set(row.uses).size!==row.uses.length) throw Error('Invalid intersection');
      rules.set(ruleKey(row),{uses:[...row.uses].sort()});
      continue;
    }
    if (!row || Object.keys(row).length !== 2 || ![row.project, row.topic].every((s) =>
      typeof s === 'string' && s.length <= 120 && (!s || slug.test(s))) || (!row.topic && !row.project))
      throw new Error('Invalid subscription');
    rules.set(ruleKey(row), { project: row.project, topic: row.topic });
  }
  if (rules.size > 30) throw new Error('Too many subscriptions');
  return [...rules.values()];
}

export const emptyUpdates = (): Updates => ({ added: [], corrected: [], withdrawn: [] });
export function advance(previous: Baseline | undefined, revision: number, items: Item[], rules: Rule[]): Baseline {
  if (previous && revision < previous.revision) throw new Error('Older edition');
  if (previous && revision === previous.revision) return previous;
  const seen: Seen = Object.fromEntries(items.filter((item) => matches(item, rules)).map((i) => [i.id, i.hash]));
  const updates = emptyUpdates();
  if (previous) {
    const active = new Set(items.flatMap((i) => [i.id, ...i.eventIds]));
    for (const id of Object.keys(seen)) {
      if (!Object.hasOwn(previous.seen, id)) updates.added.push(id);
      else if (previous.seen[id] !== seen[id]) updates.corrected.push(id);
    }
    for (const id of previous.updates.added) if (Object.hasOwn(seen, id)) {
      updates.added.push(id);
      updates.corrected = updates.corrected.filter((key) => key !== id);
    }
    for (const id of previous.updates.corrected)
      if (Object.hasOwn(seen, id) && !updates.corrected.includes(id)) updates.corrected.push(id);
    for (const id of new Set([...Object.keys(previous.seen), ...previous.updates.withdrawn]))
      if (!active.has(id)) updates.withdrawn.push(id);
  }
  return { revision, seen, updates };
}
