import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {languages} from '../../schemas/archive';
import type {Fragment} from '../../site/src/lib/search-map';
import type {ProgramRow,Chunk} from '../../site/src/lib/program-search';
import {read} from './batch';
import {write} from './distribution';

// Pagefind stores one gzip-compressed JSON fragment per HTML file. Extract
// only navigation data and the digit runs used for exact numeric filtering.
export function fragmentRow(path:string,bytes:Uint8Array,base:string):Fragment {
  const id=/^fragment\/([\w-]+)\.pf_fragment$/.exec(path)?.[1];
  const text=gunzipSync(bytes).toString('utf8');
  if(!id||!text.startsWith('pagefind_dcd{'))throw Error('Unexpected Pagefind fragment '+path);
  const {url,content}=JSON.parse(text.slice('pagefind_dcd'.length));
  if(typeof url!=='string'||!url.startsWith('/')||typeof content!=='string')throw Error('Invalid Pagefind document');
  // Pagefind removes its CJK word boundaries from result.data().content.
  const digits=content.replaceAll('\u200b','').match(/[0-9]+/g);
  return [id,base+url,[...new Set(digits)].join(' ')];
}

export function writeSearchMaps(out:string,files:{path:string;content:Uint8Array}[],base:string,revision:number) {
  const rows=files.filter(f=>f.path.endsWith('.pf_fragment')).map(f=>fragmentRow(f.path,f.content,base));
  for(const lang of languages) {
    const prefix=base+'/'+lang+'/';
    const fragments=rows.filter(([,path])=>path.startsWith(prefix)).sort(([a],[b])=>a.localeCompare(b));
    const paths=new Set(fragments.map(r=>r[1]));
    const quick:{url:string;program?:Chunk}[]=JSON.parse(read(join(out,lang,'search.json')));
    const keys=new Set<string>();
    for(const hit of quick){
      if(!paths.has(hit.url))throw Error('Missing Pagefind document '+hit.url);
      if(hit.program)keys.add(hit.program.key);
    }
    const parts=[...keys].map(key=>{
      if(!/^[a-f0-9]{24}$/.test(key))throw Error('Invalid search shard');
      const chunk:{key:string;rows:ProgramRow[]}=JSON.parse(read(join(out,lang,'program-index',key+'.json')));
      if(chunk.key!==key)throw Error('Mismatched search shard');
      return [key,chunk.rows.map(({id,fields})=>({id,fields}))];
    });
    write(join(out,lang,'program-index','lookup-'+revision+'.json'),JSON.stringify({fragments,parts}));
  }
}
