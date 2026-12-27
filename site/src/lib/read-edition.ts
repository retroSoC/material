import { readSubjects,type SubjectRows } from './subject-file';
import { readKits, type Kit } from './kits';
import type { Delta } from './trace';
import type { Snapshot } from './knowledge/library';
import { groups } from './record-keys';
import { base } from './i18n';

type Info = {bytes:number;sha256:string};
const digest=async (body:ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),
  n=>n.toString(16).padStart(2,'0')).join('');

// Resolve only fixed paths on this origin. No persistent or offline fallback.
// Only data whose manifest still matches the live root can be reused.
export type Verified = { data:Snapshot; kits?:Kit[]; subjects?:SubjectRows; delta?:Delta; manifest:Info };
export async function readEdition(revision:number,signal:AbortSignal,cached?:Verified): Promise<Verified> {
  if (!Number.isSafeInteger(revision) || revision<1) throw Error('Unpublished');
  const prefix='editions/'+revision+'/';
  async function get(path:string,info?:Info) {
    if (path!=='editions.json' && !info) throw Error('Missing entry');
    const r=await fetch(base+'/api/v1/'+path,{cache:'no-store',redirect:'error',signal});
    if(!r.ok) throw Error('Unavailable');
    const body=await r.arrayBuffer();
    if(info && (info.bytes!==body.byteLength || info.sha256!==await digest(body))) throw Error('Stale file');
    const obj=JSON.parse(new TextDecoder().decode(body));
    if(obj.revision!==revision || (path!==prefix+'archive.json' && obj.schemaVersion!==1)) throw Error('Mixed edition');
    return obj;
  }
  async function root() {
    const item=await get('editions.json');
    if(item.available?.length!==1 || item.available[0]!==revision ||
       !/^[a-f0-9]{64}$/.test(item.manifest?.sha256) || !Number.isSafeInteger(item.manifest?.bytes) ||
       item.manifest.bytes<1 || signal.aborted) throw Error('Retired');
    return item.manifest as Info;
  }
  const first=await root();
  if (cached) {
    if (cached.data.revision!==revision || cached.manifest.sha256!==first.sha256 ||
        cached.manifest.bytes!==first.bytes) throw Error('Replaced');
    return cached;
  }
  const manifest=await get(prefix+'manifest.json',first);
  const file=(path:string)=>get(path,manifest.files[path]);
  const kitsPath=prefix+'kits.json';
  const advertised=Object.hasOwn(manifest.files,kitsPath);
  const subjectPath=prefix+'subjects.json';
  const withSubjects=Object.hasOwn(manifest.files,subjectPath);
  const [data,delta,raw,rows]:[Snapshot,Delta|undefined,unknown,unknown]=await Promise.all([
    file(prefix+'archive.json'), revision>1?file('changes/'+(revision-1)+'-'+revision+'.json'):undefined,
    advertised?file(kitsPath):undefined,withSubjects?file(subjectPath):undefined,
  ]);
  const kits=advertised ? readKits(data,revision,raw) : [];
  if (data.updatedAt!==manifest.updatedAt || groups.some(g=>data[g].length!==manifest.counts[g]) ||
      data.sources.some(s=>s.verification!=='checked' || !s.url.startsWith('https://')) ||
      (revision>1 && delta?.from!==revision-1)) throw Error('Invalid edition');
  if((await root()).sha256!==first.sha256 || signal.aborted) throw Error('Edition changed');
  return {data,delta,kits,subjects:withSubjects?readSubjects(data,revision,rows):undefined,manifest:first};
}
