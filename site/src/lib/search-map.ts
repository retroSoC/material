import type {Chunk,ProgramFields,ProgramRow} from './program-search';

type Session=Pick<ProgramRow,'id'|'fields'>;
type Entry={url:string;program?:Chunk & {id:string}};
export type Fragment=[id:string,path:string,digits:string];
export type Lookup={
  fragments:Map<string,{path:string;digits:string}>;
  sessions:Session[];
};
export type HitRef={id:string;data:()=>Promise<{url:string;content:string}>};

// Bind the supplementary rows to the exact language, version and shard IDs
// in the quick index. If a deployment overlaps the query, use the old reader.
export function readLookup(raw:unknown,entries:Entry[],prefix:string):Lookup {
  const {fragments,parts}=raw as {fragments:Fragment[];parts:[string,Session[]][]};
  const byId=new Map<string,{path:string;digits:string}>();
  if(!Array.isArray(fragments)||!Array.isArray(parts))throw Error('Invalid lookup');
  for(const [id,path,digits] of fragments) {
    if(typeof id!=='string'||!path.startsWith(prefix)||typeof digits!=='string'||byId.has(id))
      throw Error('Invalid fragment row');
    byId.set(id,{path,digits});
  }
  const keys=new Map(entries.flatMap(r=>r.program?[[r.program.id,r.program.key] as const]:[]));
  const sessions:Session[]=[];
  for(const [key,rows] of parts)for(const row of rows){
    if(!keys.has(row.id)||keys.get(row.id)!==key||!row.fields||
      ['title','person','edition','org','project','technical','summary','resource']
        .some(k=>typeof row.fields[k as keyof ProgramFields]!=='string'))throw Error('Invalid lookup field');
    keys.delete(row.id);
    sessions.push(row);
  }
  if(keys.size)throw Error('Incomplete lookup');
  return {fragments:byId,sessions};
}

// Keep Pagefind rank and the numeric substring check. A missing ID can come
// from an older cached index. Limit concurrent fallback reads in that case.
export async function resultPaths(results:HitRef[],query:string,lookup:Lookup|undefined,current:()=>boolean) {
  const numeric=/^\d+$/.test(query);
  const paths=new Array<string|undefined>(results.length);
  const missing:number[]=[];
  results.forEach(({id},i)=>{
    const row=lookup?.fragments.get(id);
    if(!row)missing.push(i);
    else if(!numeric||row.digits.includes(query))paths[i]=row.path;
  });
  for(let i=0;i<missing.length;i+=12) {
    if(!current())return [];
    await Promise.all(missing.slice(i,i+12).map(async j=>{
      const match=await results[j].data();
      if(!numeric||match.content.includes(query))paths[j]=new URL(match.url,location.href).pathname;
    }));
  }
  return paths.filter((path):path is string=>!!path);
}
