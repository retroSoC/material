import { trace, type Published, type Delta } from './trace';
import type { Language } from '../../../schemas/archive';
import { base } from './i18n';

type Info = {bytes:number;sha256:string};
const digest=async (body:ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',body)),
  n=>n.toString(16).padStart(2,'0')).join('');

// Resolve only fixed paths on this origin. No persistent or offline fallback.
// Fetch the signed edition lazily once per open, then revalidate the root.
export async function readTrace(ids:string[],lang:Language,revision:number,signal:AbortSignal) {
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
    if(item.available?.length!==1 || item.available[0]!==revision || !item.manifest?.sha256) throw Error('Retired');
    return item.manifest as Info;
  }
  const first=await root();
  const manifest=await get(prefix+'manifest.json',first);
  const file=(path:string)=>get(path,manifest.files[path]);
  const [data,delta]:[Published,Delta|undefined]=await Promise.all([
    file(prefix+'archive.json'), revision>1?file('changes/'+(revision-1)+'-'+revision+'.json'):undefined,
  ]);
  const result=trace(data,ids,lang,delta);
  if((await root()).sha256!==first.sha256 || signal.aborted) throw Error('Edition changed');
  return result;
}
