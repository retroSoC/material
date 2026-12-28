import { z } from 'zod';
import type { Archive } from '../../../schemas/archive';
import { evidenceIndex } from './evidence';
import { roleKeys, type Role } from './functions';
import { subjectIndex } from './subjects';

export function subjectRows(data:Archive,revision:number,roles:ReadonlyMap<string,Role[]>) {
  const links=subjectIndex(data,evidenceIndex(data,revision));
  return [...links.values()].map(row=>({...row,roles:roles.get(row.id)??[]}));
}

// The manifest pins role assignments. Reconstruct and check all other
// associations from the edition itself, including versioned direct uses.
export function readSubjects(data:Archive,revision:number,input:unknown) {
  const ids=z.array(z.string());
  const file=z.strictObject({
    schemaVersion:z.literal(1),revision:z.literal(revision),
    subjects:z.array(z.strictObject({id:z.string(),primary:ids,related:ids,reports:ids,
      cases:z.array(z.strictObject({event:z.string(),version:z.string(),sources:ids})),
      roles:z.array(z.enum(roleKeys)).refine(a=>a.length===new Set(a).size),
    })),
  }).parse(input);
  const roles=new Map(file.subjects.map(s=>[s.id,s.roles]));
  for(const entity of data.entities) {
    if(!entity.projectReview)continue;
    const expected=entity.projectReview.functions.map(f=>f.role);
    if(JSON.stringify(expected)!==JSON.stringify(roles.get(entity.id)))throw Error('Inconsistent reviewed functions');
  }
  if (data.entities.some(e=>!['project','technology'].includes(e.kind) && roles.get(e.id)?.length) ||
      JSON.stringify(file.subjects)!==JSON.stringify(subjectRows(data,revision,roles)))
    throw Error('Inconsistent subject index');
  return file.subjects;
}
export type SubjectRows=ReturnType<typeof readSubjects>;
