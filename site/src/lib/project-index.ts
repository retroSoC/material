import { layers, type Archive, type Project } from '../../../schemas/archive';
import {roleMatch} from './functions';
import {matchesProject,projectFacts} from './project-facts';

export type ProjectFilter = {
  ids?: string[];
  purpose?: string;
  role?: string;
  layer?: string;
  access?: string;
};

// A co-mentioned project does not inherit a shuttle from the subject.
function row(entity:Project, data:Archive) {
  const review=entity.projectReview;
  const disclosure=entity.disclosure;
  const {levels}=projectFacts(entity);
  return {
    id:entity.id, name:entity.name, version:disclosure?.version??null,
    repository:disclosure?.repository??null, sourceIds:entity.sources,
    purpose:review?.purpose??null, source:review?.source??null,
    scope:review?.scope??null, locator:review?.locator??null,
    functions:review?.functions??[],
    layers:layers.map(layer=>{
      const access=levels[layer]??'unknown';
      const claim=disclosure?.layers.find(item=>item.layer===layer);
      return {layer,access,source:claim?.source??(access==='na'?review!.source:null)};
    }),
    silicon:disclosure?.silicon??null,
    runs:data.events.flatMap(e=>e.entity===entity.id && e.shuttle?[{id:e.shuttle,event:e.id}]:[]),
  };
}
export type ProjectRow=ReturnType<typeof row>;

export function isReviewedProject(entity:Project) {
  return entity.kind==='project' && !!entity.projectReview;
}

export function projectRows(data: Archive) {
  return data.entities.filter(isReviewedProject).map(e=>row(e,data))
    .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}

export function findProjects(rows:ProjectRow[],filter:ProjectFilter) {
  const {ids,role,layer,access,purpose}=filter;
  const params=new URLSearchParams();
  if(layer)params.set('layer',layer);
  if(access)params.set('access',access);
  if(purpose)params.set('purpose',purpose);
  if(ids && (ids.length<1 || ids.length>3 || new Set(ids).size!==ids.length ||
    ids.some(id=>!rows.some(r=>r.id===id))))throw Error('Expected one to three distinct project IDs in this edition');
  const byId=new Map(rows.map(r=>[r.id,r]));
  const selection=ids?ids.map(id=>byId.get(id)!):rows;
  return selection.filter(r=>{
    if(!roleMatch(r.functions.map(f=>f.role),role??''))return false;
    const levels=Object.fromEntries(r.layers.filter(l=>l.access!=='unknown').map(l=>[l.layer,l.access]));
    return matchesProject({levels,purpose:r.purpose??undefined},params);
  });
}
