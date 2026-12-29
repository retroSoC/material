import {unpackQuestions} from './question-snapshot';
import { readSubjects,type SubjectRows } from './subject-file';
import { readKits, type Kit } from './kits';
import type { Delta } from './trace';
import type { Snapshot } from './knowledge/library';
import { archiveSchema, legacyArchiveSchema, trilingualArchiveSchema, type Language } from '../../../schemas/archive';
import { datasetLanguages, groups, legacyLanguages, trilingualLanguages } from './record-keys';
import { base } from './i18n';

type Info = {bytes:number;sha256:string};
const digest=async (body:ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),
  n=>n.toString(16).padStart(2,'0')).join('');

// Resolve only fixed paths on this origin. No persistent or offline fallback.
// Only data whose manifest still matches the live root can be reused.
export type Verified = { data:Snapshot; kits?:Kit[]; subjects?:SubjectRows; delta?:Delta; manifest:Info; languages:readonly Language[] };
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
    return { manifest: item.manifest as Info, languages: datasetLanguages(item) };
  }
  const first=await root();
  const { languages, manifest: pin } = first;
  if (cached) {
    if (cached.data.revision!==revision || cached.manifest.sha256!==pin.sha256 ||
        cached.manifest.bytes!==pin.bytes || cached.languages?.join()!==languages.join()) throw Error('Replaced');
    return cached;
  }
  const manifest=await get(prefix+'manifest.json',pin);
  if (datasetLanguages(manifest) !== languages) throw Error('Mixed edition language formats');
  const file=(path:string)=>get(path,manifest.files[path]);
  async function snapshot(){
    if(revision<102)return file(prefix+'archive.json');
    const data=unpackQuestions(await file(prefix+'questions.json'));
    const expected=manifest.files[prefix+'archive.json'];
    const bytes=new TextEncoder().encode(JSON.stringify(data)+'\n');
    if(!expected || bytes.length!==expected.bytes || await digest(bytes.buffer)!==expected.sha256)
      throw Error('Question data do not match this edition');
    return data;
  }
  const kitsPath=prefix+'kits.json';
  const advertised=Object.hasOwn(manifest.files,kitsPath);
  const subjectPath=prefix+'subjects.json';
  const withSubjects=Object.hasOwn(manifest.files,subjectPath);
  const [data,delta,raw,rows]:[Snapshot,Delta|undefined,unknown,unknown]=await Promise.all([
    snapshot(), revision>1?file('changes/'+(revision-1)+'-'+revision+'.json'):undefined,
    advertised?file(kitsPath):undefined,withSubjects?file(subjectPath):undefined,
  ]);
  // Validate all localized fields, including nested roles and evidence notes.
  // Require exactly the language set advertised by the approved manifest.
  const schema = languages === legacyLanguages ? legacyArchiveSchema : languages === trilingualLanguages ? trilingualArchiveSchema : archiveSchema;
  for (const group of groups) schema.shape[group].parse(data[group]);
  const text = schema.shape.entities.element.shape.intro;
  if (Object.keys(data.wiki).length !== data.entities.length) throw Error('Incomplete wiki');
  for (const { id } of data.entities) text.parse(data.wiki[id]);
  const kits=advertised ? readKits(data,revision,raw) : [];
  if (data.updatedAt!==manifest.updatedAt || groups.some(g=>data[g].length!==manifest.counts[g]) ||
      data.sources.some(s=>s.verification!=='checked' || !s.url.startsWith('https://')) ||
      (revision>1 && delta?.from!==revision-1)) throw Error('Invalid edition');
  const final = await root();
  if(final.manifest.sha256!==pin.sha256 || final.manifest.bytes!==pin.bytes ||
     final.languages!==languages || signal.aborted) throw Error('Edition changed');
  return {data,delta,kits,subjects:withSubjects?readSubjects(data,revision,rows):undefined,manifest:pin,languages};
}
