import { parse } from 'yaml';
import { z } from 'zod';
import type { Archive } from '../../../schemas/archive';

export const roles = {
  pdk:{zh:'工艺套件',en:'PDK'},
  eda:{zh:'设计工具',en:'EDA'},
  ip:{zh:'处理器与 IP',en:'Processors & IP'},
  soc:{zh:'片上系统',en:'SoC'},
  shuttle:{zh:'流片平台',en:'Shuttles'},
  analog:{zh:'模拟与混合信号',en:'Analog & mixed signal'},
  hdl:{zh:'硬件描述语言',en:'HDL'},
  ai:{zh:'AI 与芯片设计',en:'AI + IC'},
};
export type Role = keyof typeof roles;
export const roleKeys = Object.keys(roles) as Role[];
const text = z.string().trim().min(1);
const pair = z.strictObject({zh:text,en:text});
const unique = (values:string[])=>new Set(values).size===values.length;
const ids = z.array(text).refine(unique);
const shape = z.strictObject({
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
  const byEntity = new Map<string,Role[]>();
  for (const role of roleKeys) for (const id of config?.roles[role] ?? []) {
    const entity=entities.get(id);
    if (!entity || !['technology','project'].includes(entity.kind)) {
      if (strict) throw Error('Unknown profile entity '+id);
      continue;
    }
    byEntity.set(id,[...(byEntity.get(id) ?? []),role]);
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
  return {byEntity,kits};
}

// Only approved, edition-visible profile rows are eligible. Deliberately
// omit design examples, role inventories, steward text and the raw input.
export function kitIndex(data:Archive, raw:string|null) {
  return profilesFor(data,raw).kits.map(({id,process,variants,scope,sources,tools})=>
    ({id,process,variants,scope,sources,tools}));
}
