import type { Archive, Language, Milestone } from '../../../schemas/archive';

import { designIndex } from './designs';
import { layerNames } from './i18n';
import { roleMatch, roles, unclassified } from './functions';
import { accessOptions, matchesProject, projectFacts, purposeNames, type ProjectFacts } from './project-facts';
import {geography,matchesGeo,placeIndex,placeRoles,type GeoInfo} from './places';
import { involves, scopes, type Scope } from './subjects';
import { bilingualContent, lastBilingualRevision, trilingualContent, lastTrilingualRevision } from './record-keys';

export type LegacyRule = { project:string; topic:string };
export type ProjectConditions = {layer?:string; access?:string; purpose?:string; role?:string};
export type ProjectRule = {compareProjects:string[]} | ProjectConditions;
export type InstanceRule = {design:string} | {run:string};
export type Rule = InstanceRule | LegacyRule | ProjectRule | {entity:string;scope:Scope} | {uses:string[]} | {region:string;placeRole:string};
export type CaseLink={event:string;version:string;targets:string[]};
export type Item = {
  id: string; path: string; title: string; date: string; hash: string; legacyHash?:string; bilingualHash?:string; trilingualHash?:string;
  design?: {run:string};
  shuttle?: true;
  profile?: ProjectFacts & { roles:string[]; source:string };
  eventIds: string[]; conditions: { projects: string[]; topics: string[]; geography?:GeoInfo; cases?:CaseLink[] }[];
};
export type Seen = Record<string, string>;
export type Updates = { added: string[]; corrected: string[]; withdrawn: string[]; left?:string[] };
export type Baseline = { revision: number; seen: Seen; updates: Updates };

export function feedItems(data: Archive, lang: Language, hash: (value: unknown) => string,
  article?: (id:string)=>unknown): Item[] {
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = new Map(data.events.map((e) => [e.id, e]));
  const places=placeIndex(data);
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
    return { geography:geography(e,places),projects:[e.entity,...(e.related??[])], topics:e.topics??[],
      cases:[...groups].map(([version,ids])=>({event:e.id,version,targets:[...ids]})) };
  };
  function make(row: Milestone | Archive['news'][number], related: Milestone[]) {
    const report = 'source' in row;
    const ids = new Set([...related.flatMap((e) => e.sources), ...(report ? [row.source] : [])]);
    const locations=related.flatMap(e=>[e.location,...(e.placeLinks??[]).map(l=>l.place)])
      .flatMap(id=>id&&places.has(id)?[places.get(id)!]:[]);
    // v94 and older saved only the event/report and their direct evidence.
    const legacyHash=locations.length
      ? hash(bilingualContent([row,related,[...ids].map(id=>sources.get(id))])) : undefined;
    for(const p of locations)for(const id of p.sources)ids.add(id);
    const evidence = [...ids].map((id) => sources.get(id));
    const payload = locations.length ? [row,related,evidence,locations] : [row,related,evidence];
    const bilingualHash = Object.hasOwn(row.title, 'zh-tw') ? hash(bilingualContent(payload)) : undefined;
    return {
      id: row.id, path: report ? 'news' : 'events', title: row.title[lang],
      date: report ? sources.get(row.source)?.published ?? '' : row.on,
      legacyHash, bilingualHash,
      trilingualHash: Object.hasOwn(row.title,'ja') ? hash(trilingualContent(payload)) : undefined,
      hash: hash(payload), eventIds: related.map((e) => e.id), conditions: related.map(condition),
    };
  }
  // A project is a separate record. No event conditions means that legacy
  // rules keep their scope. Only a digest of the article goes to the browser.
  const profiles: Item[] = [];
  for (const entity of data.entities) {
    const review=entity.projectReview;
    if(entity.kind!=='project' || !review) continue;
    const cited=entity.sources.map(id=>sources.get(id));
    if(cited.some(s=>s?.verification!=='checked') ||
      ![review.source,...review.functions.map(f=>f.source),...(entity.disclosure?.layers??[]).map(l=>l.source)]
        .every(s=>entity.sources.includes(s))) continue;
    const body = article?.(entity.id);
    const oldBody = Array.isArray(body) ? body.slice(0,3) : body;
    profiles.push({
      id:entity.id, path:'wiki', title:entity.name[lang], date:'', eventIds:[], conditions:[],
      hash:hash([entity,cited,body]),
      trilingualHash: Object.hasOwn(entity.name,'ja') ? hash(trilingualContent([entity,cited,oldBody])) : undefined,
      profile:{ ...projectFacts(entity), roles:review.functions.map(f=>f.role), source:review.source },
    });
  }
  // A run displays its own evidence and its individual designs. When both are
  // followed, keep one design item regardless of the number of observations.
  // Only the design's own claims enter its digest, never sibling observations.
  const instances: Item[]=[];
  for(const run of data.tapeouts){
    if(run.status==='host')continue;
    const metric=data.metrics.find(m=>m.shuttle===run.id);
    const refs=[...new Set([...run.sources,...metric?.sources??[]])].map(id=>sources.get(id));
    if(!refs.every(s=>s?.verification==='checked'))continue;
    instances.push({
      id:run.id,path:'tapeouts',title:run.name,date:'',shuttle:true,eventIds:[],conditions:[],
      hash:hash([run,metric,refs]),
    });
  }
  const availableRuns=new Set(instances.map(item=>item.id));
  for(const row of designIndex(data).rows){
    if(!availableRuns.has(row.run.id))continue;
    const claims=row.claims.map(({event,link})=>({
      event:event.id,on:event.on,end:event.end,link,refs:link.sources.map(id=>sources.get(id)),
    }));
    instances.push({
      id:row.id,path:'tapeouts',design:{run:row.run.id},eventIds:[],conditions:[],date:'',
      title:row.run.name+(row.entry?' #'+row.entry:'')+' · '+row.claims[0].link.name[lang],
      hash:hash(claims),
    });
  }
  // A report and its related events are one notification, even across several rules.
  return [
    ...data.news.map((n) => make(n, n.events.map((id) => events.get(id)!))),
    ...data.events.filter((e) => !covered.has(e.id)).map((e) => make(e, [e])),
    ...profiles,...instances,
  ].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

const fields = ['layer','access','purpose','role'] as const;
export function isProjectRule(rule:Rule):rule is ProjectRule {
  return 'compareProjects' in rule || fields.some(key=>Object.hasOwn(rule,key));
}

export function matches(item: Item, rules: Rule[]) {
  return rules.some(r=>{
    if('design' in r)return !!item.design && item.id===r.design;
    if('run' in r)return (item.shuttle && item.id===r.run) || item.design?.run===r.run;
    if(isProjectRule(r)) {
      if(!item.profile) return false;
      if('compareProjects' in r) return r.compareProjects.includes(item.id);
      return roleMatch(item.profile.roles,r.role??'') && matchesProject(item.profile,new URLSearchParams(r));
    }
    return item.conditions.some(c=>{
      if ('region' in r) return !!c.geography && matchesGeo(c.geography,r);
      if ('entity' in r) return involves(c.projects[0],c.projects,r.entity,r.scope);
      if ('uses' in r) return r.uses.length>0 && c.cases?.some(v=>r.uses.every(t=>v.targets.includes(t)));
      return (!r.project || c.projects.includes(r.project)) && (!r.topic || c.topics.includes(r.topic));
    });
  });
}

// Losing one project pauses its whole comparison. Other saved rules remain independent.
export function matchingItems(items: Item[], rules: Rule[]) {
  const available=new Set(items.filter(item=>item.profile).map(item=>item.id));
  const active=rules.filter(r=>!('compareProjects' in r) || r.compareProjects.every(id=>available.has(id)));
  return items.filter(item=>matches(item,active));
}

const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
export const ruleKey = (r:Rule) => 'design' in r ? 'design:'+r.design : 'run' in r ? 'run:'+r.run :
  'compareProjects' in r ? 'compare:'+r.compareProjects.slice().sort().join(',') :
  isProjectRule(r) ? 'profile:'+fields.map(k=>k==='role'?r.role?.split(',').sort().join(','):r[k]).join('/') :
  'region' in r ? 'region:'+r.region+'/'+r.placeRole :
  'entity' in r ? 'entity:'+r.entity+'/'+r.scope :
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
    if(Object.hasOwn(row,'design') || Object.hasOwn(row,'run')){
      const isDesign=Object.hasOwn(row,'design');
      const id=isDesign?row.design:row.run;
      if(Object.keys(row).length!==1 || !validId(id))throw Error('Invalid instance rule');
      const rule=isDesign?{design:id}:{run:id};
      rules.set(ruleKey(rule),rule);
      continue;
    }
    if(Object.hasOwn(row,'compareProjects')){
      const ids=row.compareProjects;
      if(Object.keys(row).length!==1 || !Array.isArray(ids) || ids.length<2 || ids.length>3 ||
        !ids.every(validId) || new Set(ids).size!==ids.length) throw Error('Invalid comparison');
      const rule={compareProjects:[...ids].sort()};
      rules.set(ruleKey(rule),rule);
      continue;
    }
    if(fields.some(k=>Object.hasOwn(row,k))){
      const next:ProjectConditions={};
      if(Object.keys(row).some(k=>!fields.some(field=>field===k)) ||
        Object.hasOwn(row,'layer')!==Object.hasOwn(row,'access')) throw Error('Incomplete project filter');
      if(Object.hasOwn(row,'layer')){
        if(!validId(row.layer)||!Object.hasOwn(layerNames,row.layer)||
           !validId(row.access)||!Object.hasOwn(accessOptions,row.access)) throw Error('Invalid layer status');
        next.layer=row.layer;
        next.access=row.access;
      }
      if(Object.hasOwn(row,'purpose')){
        if(!validId(row.purpose)||!Object.hasOwn(purposeNames,row.purpose)) throw Error('Invalid purpose');
        next.purpose=row.purpose;
      }
      if(Object.hasOwn(row,'role')){
        const keys:string[]=typeof row.role==='string'?row.role.split(','):[];
        if(!keys.length || new Set(keys).size!==keys.length ||
          (row.role!==unclassified && keys.some(k=>!Object.hasOwn(roles,k)||k==='pdk')))
          throw Error('Invalid project roles');
        next.role=keys.sort().join(',');
      }
      rules.set(ruleKey(next),next);
      continue;
    }
    if(Object.hasOwn(row,'region')){
      if(Object.keys(row).length!==2 || typeof row.region!=='string' || !/^[a-z]{2}$/.test(row.region)
        || !Object.hasOwn(row,'placeRole') || (row.placeRole!==''&&!placeRoles.includes(row.placeRole)))
        throw Error('Invalid region rule');
      rules.set(ruleKey(row),{region:row.region,placeRole:row.placeRole});
      continue;
    }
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

export function subscriptionVersion(rules:Rule[]) {
  return rules.some(r=>'design' in r || 'run' in r)?5:rules.some(isProjectRule)?4:rules.some(r=>'region' in r)?3:rules.every(r=>'project' in r)?1:2;
}

export function importedRules(data:unknown) {
  if(!data||typeof data!=='object'||!('rules' in data)||!('version' in data)||
     typeof data.version!=='number'||![1,2,3,4,5].includes(data.version)) throw Error('Invalid subscription file');
  const rules=parseRules(data.rules);
  if(subscriptionVersion(rules)>data.version) throw Error('Unsupported selection');
  return rules;
}

export const emptyUpdates = (): Updates => ({ added: [], corrected: [], withdrawn: [] });

// A deliberate edit starts tracking new matches from this edition. It does
// not acknowledge pending changes from the prior selection.
export function changeRules(previous: Baseline | undefined, revision: number, items: Item[], rules: Rule[]): Baseline {
  const next = advance(undefined, revision, items, rules);
  if (!previous) return next;
  const current = previous.updates;
  const included = (id: string) => Object.hasOwn(next.seen, id);
  for (const key of ['added', 'corrected'] as const)
    next.updates[key] = current[key].filter(included);
  next.updates.withdrawn = current.withdrawn;
  const left = current.left?.filter(id => !included(id));
  if (left?.length) next.updates.left = left;
  return next;
}

export function advance(previous: Baseline | undefined, revision: number, items: Item[], rules: Rule[]): Baseline {
  if (previous && revision < previous.revision) throw new Error('Older edition');
  if (previous && revision === previous.revision) return previous;
  const seen: Seen = Object.fromEntries(matchingItems(items,rules).map((i) => [i.id, i.hash]));
  const updates = emptyUpdates();
  if (previous) {
    // A reader can skip both the location and the translation migration.
    // Compare the evidence they actually saw, then store the full new hash.
    const priorHashes = previous.revision <= lastBilingualRevision
      ? new Map(items.map(item=>[item.id,previous.revision<95 && revision>=95 && item.legacyHash
        ? item.legacyHash : item.bilingualHash]))
      : previous.revision <= lastTrilingualRevision && revision > lastTrilingualRevision
        ? new Map(items.map(item=>[item.id,item.trilingualHash])) : undefined;
    const active = new Set(items.flatMap((i) => [i.id, ...i.eventIds]));
    for (const id of Object.keys(seen)) {
      if (!Object.hasOwn(previous.seen, id)) updates.added.push(id);
      else if (previous.seen[id] !== seen[id] && previous.seen[id] !== priorHashes?.get(id)) updates.corrected.push(id);
    }
    for (const id of previous.updates.added) if (Object.hasOwn(seen, id)) {
      updates.added.push(id);
      updates.corrected = updates.corrected.filter((key) => key !== id);
    }
    for (const id of previous.updates.corrected)
      if (Object.hasOwn(seen, id) && !updates.corrected.includes(id)) updates.corrected.push(id);
    // A live project can cease to match after an evidence correction. Distinguish
    // that from withdrawal without retaining the withdrawn title or evidence.
    const profiles=new Map(items.filter(item=>item.profile).map(item=>[item.id,item]));
    for (const id of new Set([...Object.keys(previous.seen), ...(previous.updates.left??[]), ...previous.updates.withdrawn])) {
      if (!active.has(id)) updates.withdrawn.push(id);
      else if(profiles.has(id) && !Object.hasOwn(seen,id) &&
        (previous.updates.left?.includes(id) || previous.seen[id] && profiles.get(id)!.hash!==previous.seen[id]))
        (updates.left??=[]).push(id);
    }
  }
  return { revision, seen, updates };
}
