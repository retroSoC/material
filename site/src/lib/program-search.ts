import type { Language } from '../../../schemas/archive';
import { fold } from './browse';
import { labels } from './program-labels';

export const facetKeys = ['year','edition','person','org','project','resource'] as const;
export type FacetKey = typeof facetKeys[number];
export type ProgramFields = Record<'title'|'person'|'edition'|'org'|'project'|'technical'|'summary'|'resource',string>;
export type ProgramRow = {
  id:string; event:string; title:string; kind:string; on:string; time:string; caption:string;
  fields:ProgramFields; facets:Record<FacetKey,string[]>;
};
export type Chunk = { url:string; event:string; year:string; key:string };
export const pageSize = 12;

export function matchFields(fields:ProgramFields, query:string, lang:Language) {
  const reasons = new Set<string>();
  for (const word of fold(query).split(/\s+/).filter(Boolean)) {
    const field = (Object.keys(fields) as (keyof ProgramFields)[]).find(k=>fields[k].includes(word));
    if (!field) return null;
    reasons.add(labels[field][lang]);
  }
  return [...reasons];
}

export function filterRow(row:ProgramRow, params:URLSearchParams, lang:Language) {
  const reasons = matchFields(row.fields,params.get('q') ?? '',lang);
  if (!reasons) return null;
  for (const key of facetKeys) {
    const value = params.get(key);
    if (!value) continue;
    if (!row.facets[key].includes(value)) return null;
    reasons.push(labels[key][lang]);
  }
  const tech = fold(params.get('topic') ?? '');
  if (tech) {
    if (!tech.split(/\s+/).every(t=>[row.fields.technical,row.fields.project,row.fields.summary,row.fields.title]
      .some(field=>field.includes(t)))) return null;
    reasons.push(labels.topic[lang]);
  }
  return [...new Set(reasons)];
}

export function selectChunks(chunks:Chunk[],params:URLSearchParams) {
  return chunks.filter(c=>(!params.get('year') || params.get('year')===c.year) &&
    (!params.get('edition') || params.get('edition')===c.event));
}

const loads = new Map<string,Promise<ProgramRow[]>>();
export function fetchChunk(chunk:Chunk) {
  const running = loads.get(chunk.url);
  if (running) return running;
  const job = fetch(chunk.url,{redirect:'error'}).then(async response=>{
    if (!response.ok) throw Error('Missing program index');
    const data = await response.json();
    if (data.key!==chunk.key || !Array.isArray(data.rows) ||
        data.rows.some((r:ProgramRow)=>r.event!==chunk.event || r.on.slice(0,4)!==chunk.year ||
          !/^[a-z][a-z0-9-]*$/.test(r.id))) throw Error('Mismatched program index');
    return data.rows as ProgramRow[];
  }).catch(error=>{loads.delete(chunk.url);throw error;});
  loads.set(chunk.url,job);
  return job;
}
