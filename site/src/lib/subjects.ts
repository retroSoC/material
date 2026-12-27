import type { Archive } from '../../../schemas/archive';
import type { evidenceIndex } from './evidence';

export const scopes=['all','primary','related'] as const;
export type Scope=typeof scopes[number];

export function involves(primary:string, participants:string[], id:string, scope='all') {
  if (scope==='primary') return primary===id;
  if (scope==='related') return primary!==id && participants.includes(id);
  return scope==='all' && (primary===id || participants.includes(id));
}

export function subjectIndex(data:Archive, evidence:ReturnType<typeof evidenceIndex>) {
  const byEvent=new Map<string,Set<string>>();
  const bySource=new Set(data.sources.map(s=>s.id));
  for (const n of data.news) if (bySource.has(n.source)) for (const id of n.events) {
    if (!byEvent.has(id)) byEvent.set(id,new Set());
    byEvent.get(id)!.add(n.id);
  }
  const entries=data.entities.map(({id})=>{
    const primary:string[]=[],related:string[]=[];
    const reports=new Set<string>();
    for(const e of data.events) {
      if (!involves(e.entity,e.related??[],id) || !e.sources.every(s=>bySource.has(s))) continue;
      (e.entity===id ? primary : related).push(e.id);
      for (const n of byEvent.get(e.id)??[]) reports.add(n);
    }
    const available=new Set([...primary,...related]);
    const cases=evidence.matching([id]).filter(c=>available.has(c.event.id)).map(c=>({
      event:c.event.id,version:c.version,
      sources:[...new Set(c.edges.filter(t=>t.target===id).flatMap(t=>t.citations.map(s=>s.id)))],
    }));
    return {id,primary:primary.sort(),related:related.sort(),reports:[...reports].sort(),cases};
  });
  return new Map(entries.map(e=>[e.id,e]));
}
