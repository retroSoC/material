import { parse } from 'yaml';
import { z } from 'zod';
import type { Archive } from '../../../schemas/archive';

import {roleKeys,type Role} from './functions';
export {roles,roleKeys,type Role} from './functions';

const text = z.string().trim().min(1);
const pair = z.strictObject({zh:text,'zh-tw':text,en:text, ja: text});
const unique = (values:string[])=>new Set(values).size===values.length;
const ids = z.array(text).refine(unique);
const shape = z.strictObject({
  functionSources:z.record(text,text).optional(),
  roles:z.record(z.enum(roleKeys),ids),
  kits:z.array(z.strictObject({
    id:text, process:text, variants:text, steward:pair, scope:pair, sources:ids.refine(s=>s.length>0),
    tools:z.array(z.strictObject({id:text,source:text,detail:pair})).refine(rows=>unique(rows.map(r=>r.id))),
    design:text, evidence:text,
  })).refine(rows=>unique(rows.map(k=>k.id)) && unique(rows.map(k=>k.process))),
});

// Missing evidence in a partial publication removes that part of the profile.
// Validate all references against the complete draft before signing.
export function profilesFor(data:Archive, raw:string|null, strict=false) {
  const config = raw ? shape.parse(parse(raw)) : null;
  const entities = new Map(data.entities.map(item=>[item.id,item]));
  const sources = new Set(data.sources.filter(s=>s.verification==='checked').map(s=>s.id));
  const functionSources=new Map<string,string>();
  const byEntity = new Map<string,Role[]>();
  for (const role of roleKeys) for (const id of config?.roles[role] ?? []) {
    const entity=entities.get(id);
    if (!entity || !['technology','project'].includes(entity.kind)) {
      if (strict) throw Error('Unknown profile entity '+id);
      continue;
    }
    const ref=config?.functionSources?.[id];
    if(ref) {
      if(!sources.has(ref)||!entity.sources.includes(ref)) {
        if (strict) throw Error('Missing function evidence '+id);
        continue;
      }
      functionSources.set(id,ref);
    }
    byEntity.set(id,[...(byEntity.get(id) ?? []),role]);
  }
  // A reviewed entity owns its whole function list. Never fall back to
  // legacy assignments when a supporting source is absent or withdrawn.
  for(const entity of data.entities){
    const review=entity.projectReview;
    if(!review)continue;
    const roles:Role[]=[];
    for(const claim of review.functions){
      if(sources.has(claim.source) && entity.sources.includes(claim.source))roles.push(claim.role);
      else if(strict)throw Error('Missing project function evidence '+entity.id);
    }
    const prior=byEntity.get(entity.id)??[];
    if(strict && prior.some(role=>!roles.includes(role)))throw Error('Conflicting legacy function '+entity.id);
    byEntity.delete(entity.id);
    // Keep legacy citations available to the historical profile validator.
    if(roles.length)byEntity.set(entity.id,roles);
  }
  const kits = (config?.kits ?? []).flatMap(kit=>{
    const runs=data.tapeouts.filter(run=>run.process===kit.process && run.status!=='host');
    const valid=byEntity.get(kit.id)?.includes('pdk') && kit.sources.every(id=>sources.has(id));
    const tools=kit.tools.filter(t=>byEntity.get(t.id)?.includes('eda') && sources.has(t.source));
    const design=data.events.find(e=>e.id===kit.design && e.sources.includes(kit.evidence)
      && sources.has(kit.evidence) && entities.has(e.entity));
    if (strict && (!valid || !design || !runs.length || tools.length!==kit.tools.length))
      throw Error('Missing kit evidence '+kit.id);
    if (!valid) return [];
    return [{...kit, tools, design, runs}];
  });
  if (strict && config && kits.length!==config.roles.pdk.length) throw Error('Incomplete kit profiles');
  if(strict && Object.keys(config?.functionSources??{}).some(id=>!functionSources.has(id)))
    throw Error('Unassigned function evidence');
  return {byEntity,kits,functionSources};
}

// Only approved, edition-visible profile rows are eligible. Deliberately
// omit design examples, role inventories, steward text and the raw input.
export function kitIndex(data:Archive, raw:string|null) {
  return profilesFor(data,raw).kits.map(({id,process,variants,scope,sources,tools})=>
    ({id,process,variants,scope,sources,tools}));
}
