import type {Archive,DesignLink} from '../../../schemas/archive';
import {designIndex} from './designs';

export function designRecords(data:Archive){
  return designIndex(data).rows.map(({id,project,run,revision,entry,claims})=>({
    id,project:project.id,run:run.id,entry:entry??null,revision:revision??null,
    process:run.process??null,processSource:run.processSource??null,
    claims:claims.map(({event,link})=>({
      event:event.id,on:event.on,role:link.role,stage:link.stage,
      name:link.name,note:link.note,sources:link.sources,
    })),
  }));
}
export type DesignRecord = ReturnType<typeof designRecords>[number];
export type DesignFilter = {ids?:string[]; project?:string; run?:string; revision?:string; role?:string; stage?:string};

export function matchesDesignClaim(claim:Pick<DesignLink,'role'|'stage'>, f:Pick<DesignFilter,'role'|'stage'>){
  return (f.role===undefined||claim.role===f.role) && (f.stage===undefined||claim.stage===f.stage);
}
export function selectDesigns(rows:DesignRecord[], f:DesignFilter={}){
  const ids=f.ids;
  const byId=new Map(rows.map(r=>[r.id,r]));
  if(ids && (!ids.length||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!byId.has(id))))
    throw Error('Expected one to three distinct design IDs in this edition');
  return (ids?ids.map(id=>byId.get(id)!):rows).flatMap(row=>{
    if((f.run!==undefined&&f.run!==row.run)||(f.project!==undefined&&f.project!==row.project)||
      (f.revision!==undefined&&f.revision!==row.revision))return [];
    const claims=row.claims.filter(c=>matchesDesignClaim(c,f));
    return claims.length?[{...row,claims}]:[];
  });
}

// Both directions point to one record. Lookups never infer links from participants.
export function designDirectory(data:Archive) {
  const designs=designRecords(data);
  const reverse=(key:'project'|'run')=>Object.fromEntries([...new Set(designs.map(r=>r[key]))].sort()
    .map(id=>[id,designs.filter(r=>r[key]===id).map(r=>r.id)]));
  return {designs,byProject:reverse('project'),byRun:reverse('run')};
}
