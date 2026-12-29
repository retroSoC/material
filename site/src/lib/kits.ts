import { z } from 'zod';
import type { Archive } from '../../../schemas/archive';

const text=z.string().trim().min(1);
const legacy=z.strictObject({zh:text,en:text});
const trilingual=legacy.extend({'zh-tw':text});
const pair=trilingual.extend({ja:text});
const unique=(ids:string[])=>ids.length===new Set(ids).size;
const makeKit=<T extends typeof legacy|typeof trilingual|typeof pair>(pair:T)=>z.strictObject({
  id:text,process:text,variants:text,scope:pair,sources:z.array(text).min(1).refine(unique),
  tools:z.array(z.strictObject({id:text,source:text,detail:pair})).refine(rows=>unique(rows.map(t=>t.id))),
});
const kit=makeKit(pair);
export type Kit=z.infer<typeof kit>;

// This file is approved with the interface. It is not a new archive group.
// Older editions without an advertised index can answer no configuration queries.
export function readKits(data:Archive,revision:number,input:unknown) {
  const {kits}=z.strictObject({schemaVersion:z.literal(1),revision:z.literal(revision),
    kits:z.array(data.entities.length && !('zh-tw' in data.entities[0].name) ? makeKit(legacy) : data.entities.length && !('ja' in data.entities[0].name) ? makeKit(trilingual) : kit).refine(rows=>unique(rows.map(k=>k.id))),
  }).parse(input);
  const sources=new Set(data.sources.filter(s=>s.verification==='checked').map(s=>s.id));
  const entities=new Set(data.entities.filter(e=>e.kind==='technology'||e.kind==='project').map(e=>e.id));
  for (const k of kits) {
    if (!entities.has(k.id) || !k.sources.every(s=>sources.has(s)) ||
      k.tools.some(t=>!entities.has(t.id) || !sources.has(t.source))) throw Error('Missing configuration evidence');
  }
  return kits as Kit[];
}
