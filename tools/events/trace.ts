import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {z} from 'zod';
import type {Archive} from '../../schemas/archive';
import {programGraph,otherEnd,traceRoots,type Edge} from '../../site/src/lib/program-graph';
import {programIndex} from '../../site/src/lib/programs';
import {save} from '../editorial/translation';

const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const checkpoint=z.object({
  format:z.literal(1),roots:z.array(z.string()),depth:z.int().nonnegative(),
  visited:z.record(z.string(),z.string().regex(/^[\da-f]{64}$/)),
});
type Checkpoint=z.infer<typeof checkpoint>;
type Scope={roots?:string[]; depth?:number; limit?:number};
type Visit={id:string; depth:number; revision:string; sources:string[]; questions:string[]};

export function traceCatalog(data:Archive) {
  const index=programIndex(data);
  const graph=programGraph(index);
  const entries=new Map<string,Omit<Visit,'depth'>>();
  for(const [id,edges] of graph) {
    const detail=index.items.get(id)?.detail;
    const event=index.events.get(id);
    const entity=index.entities.get(id);
    const {details:_,...parent}=event??{};
    const facts=detail??entity??parent;
    const proofs=[
      ...edges.flatMap(e=>[e.evidence,e.identity]),
      detail?.evidence,detail?.summaryEvidence,detail?.technicalEvidence,
      ...(detail?.credits??[]).flatMap(c=>[c.evidence,c.identityEvidence]),
      ...(detail?.resources??[]).map(r=>r.evidence),
      ...(detail?.counts??[]).map(c=>c.evidence),
    ];
    const sources=[...new Set([
      ...(entity?.sources??[]),...(event?.sources??[]),...proofs.flatMap(p=>p?[p.source]:[]),
    ])].sort();
    const questions=[
      ...(detail?.credits??[]).filter(c=>!c.actor).map(c=>'identity: '+c.name),
      ...(detail?.resources??[]).filter(r=>r.availability!=='reachable').map(r=>'resource: '+r.url),
      ...(detail?.limitations?[detail.limitations.en]:[]),
      ...(detail && ['tentative','listed','catalogued'].includes(detail.status)?['status: '+detail.status]:[]),
    ];
    const revision=digest([facts,edges,sources.map(k=>index.sources.get(k))]);
    entries.set(id,{id,revision,sources,questions});
  }
  return {graph,entries};
}

// Rediscover the frontier from the current roots. Reusing only exact revisions
// drops removed edges and unreachable subgraphs, even after an interrupted run.
export function trace(catalog:ReturnType<typeof traceCatalog>,scope:Scope={},previous?:Checkpoint,
  persist?:(state:Checkpoint)=>void) {
  const {graph,entries}=catalog;
  const {roots=traceRoots,depth=3,limit=Infinity}=scope;
  if (!roots.length || !Number.isSafeInteger(depth) || depth<0 ||
    (limit!==Infinity && (!Number.isSafeInteger(limit)||limit<0))) throw Error('Invalid trace scope');
  const queue=[...new Set(roots)].map(id=>({id,depth:0}));
  const discovered=new Set(roots);
  const visited:Record<string,string>=Object.create(null);
  const records:Visit[]=[],pending:Visit[]=[];
  const edges=new Set<Edge>();
  const expanded:string[]=[],reopened:string[]=[];
  const state=():Checkpoint=>({format:1,roots,depth,visited:{...previous?.visited,...visited}});
  for (const node of queue) {
    const entry=entries.get(node.id);
    if(!entry)throw Error('Unknown program node '+node.id);
    const row={...entry,depth:node.depth};
    const old=previous?.visited[node.id];
    if(node.depth>depth || (old!==entry.revision && expanded.length>=limit)) {
      pending.push(row);
      continue;
    }
    for(const edge of graph.get(node.id)??[]) {
      edges.add(edge);
      const id=otherEnd(edge,node.id);
      if(!discovered.has(id)) {
        discovered.add(id);
        queue.push({id,depth:node.depth+1});
      }
    }
    records.push(row);
    visited[node.id]=entry.revision;
    if(old!==entry.revision) {
      expanded.push(node.id);
      if(old)reopened.push(node.id);
      if(expanded.length%16===0)persist?.(state());
    }
  }
  const report={format:1 as const,roots,depth,visited,records,pending,edges:[...edges]};
  return {report,expanded,reopened};
}

export function resumeTrace(data:Archive,scope:Scope,file:string) {
  const previous=existsSync(file)?checkpoint.parse(JSON.parse(readFileSync(file,'utf8'))):undefined;
  // An interrupted scan retains its scope as well as all completed fingerprints.
  const current=scope.roots ? scope : {...scope,roots:previous?.roots,depth:scope.depth??previous?.depth};
  const result=trace(traceCatalog(data),current,previous,state=>save(file,JSON.stringify(state)+'\n'));
  save(file,JSON.stringify(result.report,null,2)+'\n');
  return result;
}
