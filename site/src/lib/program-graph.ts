import type {EventDetail} from '../../../schemas/archive';
import type {ProgramIndex} from './programs';

type Link = NonNullable<EventDetail['links']>[number];
type Credit = NonNullable<EventDetail['credits']>[number];
export type Edge = {
  from:string; to:string; record:string;
  relation:Link['relation']|Credit['role']|'contains'|'context';
  evidence:EventDetail['evidence']; identity?:EventDetail['evidence'];
};

// Keep the direction of the assertion even when following its backlink.
// The record is part of the provenance. Two talks can support the same edge.
export function programGraph(index:ProgramIndex) {
  const incident=new Map<string,Edge[]>();
  function add(edge:Edge) {
    for (const id of [edge.from,edge.to]) {
      const list=incident.get(id)??[];
      list.push(edge);
      incident.set(id,list);
    }
  }
  for (const {event,detail:d} of index.items.values()) {
    const record=d.id;
    add({from:d.partOf??event.id,to:record,record,relation:'contains',evidence:d.evidence});
    for (const l of d.links??[]) {
      add({from:l.subject??record,to:l.target,record,relation:l.relation,evidence:l.evidence});
    }
    for (const c of d.credits??[]) if (c.actor) {
      add({from:record,to:c.actor,record,relation:c.role,evidence:c.evidence,identity:c.identityEvidence});
    }
    for (const l of d.relatedEvents??[]) {
      add({from:record,to:l.event,record,relation:'context',evidence:l.evidence});
    }
  }
  for (const e of index.events.values()) for (const l of e.programContext??[]) {
    add({from:e.id,to:l.event,record:e.id,relation:'context',evidence:l.evidence});
  }
  return incident;
}
export const otherEnd=(edge:Edge,id:string)=>edge.from===id?edge.to:edge.from;

// Reading paths select existing edges only. No direct relation is derived from a path.
const readings=[
  {root:'fsic-2025-s014',steps:[
    ['greyhound','about'],['yosys','uses'],['yosys-bachelor-2013','about'],
  ], branches:[]},
  {root:'fsic-2025-s057',steps:[
    ['librelane','about'],['librelane-30-chip','about'],
  ], branches:['sg13g2','sg13cmos5l','gf180mcu']},
] as const;
export const traceRoots=readings.map(r=>r.root);
export function readingPaths(graph:ReturnType<typeof programGraph>) {
  return readings.flatMap(({root,steps,branches})=>{
    let id:string=root;
    const path:Edge[]=[];
    for(const [target,relation] of steps) {
      const edge=graph.get(id)?.find(e=>otherEnd(e,id)===target && e.relation===relation &&
        (e.record===root || e.record===target));
      // Signed earlier editions and partial batches may lack a step.
      if (!edge) return [];
      path.push(edge);
      id=target;
    }
    for(const target of branches) {
      const edge=graph.get(id)?.find(e=>e.from===id && e.relation==='supports' && e.to===target);
      if (!edge) return [];
      path.push(edge);
    }
    return [{root,path}];
  });
}
