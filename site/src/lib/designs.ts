import type {Archive,DesignLink,Milestone} from '../../../schemas/archive';

export type DesignEvidence = {
  id:string;
  project:Archive['entities'][number];
  run:Archive['tapeouts'][number];
  entry?:string;
  revision?:string;
  claims:{event:Milestone;link:DesignLink}[];
};

// Keep each event's role, scope and evidence together. No highest-stage
// roll-up: a test may cover a single circuit, or even report a failure.
export function designIndex(data:Archive) {
  const projects=new Map(data.entities.filter(p=>p.kind==='project').map(p=>[p.id,p]));
  const runs=new Map(data.tapeouts.filter(r=>r.status!=='host').map(r=>[r.id,r]));
  const checked=new Set(data.sources.filter(s=>s.verification==='checked').map(s=>s.id));
  const instances=new Map<string,DesignEvidence>();
  for(const event of data.events){
    for(const link of event.designLinks??[]){
      const project=projects.get(link.project), run=runs.get(link.run);
      if(!project || !run || !link.sources.length ||
        !link.sources.every(id=>event.sources.includes(id)&&checked.has(id)))continue;
      const {id,entry,revision}=link;
      const item:DesignEvidence=instances.get(id)??{id,project,run,entry,revision,claims:[]};
      item.claims.push({event,link});
      instances.set(id,item);
    }
  }
  const rows=[...instances.values()].sort((a,b)=>a.id.localeCompare(b.id,'en'));
  for(const row of rows)row.claims.sort((a,b)=>a.event.on.localeCompare(b.event.on)||a.event.id.localeCompare(b.event.id));
  return {
    rows,
    forProject:(id:string)=>rows.filter(r=>r.project.id===id),
    forRun:(id:string)=>rows.filter(r=>r.run.id===id),
    forEvent:(id:string)=>rows.flatMap(r=>{
      const claims=r.claims.filter(c=>c.event.id===id);
      return claims.length?[{...r,claims}]:[];
    }),
  };
}
