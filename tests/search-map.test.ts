import {gzipSync} from 'node:zlib';
import {expect,it,vi} from 'vitest';
import {fragmentRow} from '../tools/editorial/search-map';
import {resultPaths,readLookup,type HitRef} from '../site/src/lib/search-map';

const prefix='/material/en/';
const encode=(id:string,name:string,content:string)=>fragmentRow('fragment/en_'+id+'.pf_fragment',
  gzipSync('pagefind_dcd'+JSON.stringify({url:'/en/wiki/'+name+'/',content})),'/material');
const fragments=[encode('a','one','rev 2021 01, 2021'),encode('b','two','2021\u200b01b')];
const lookup=readLookup({fragments,parts:[]},[],prefix);

it('preserves Pagefind order and literal digit runs without reading hit bodies',async()=>{
  const data=vi.fn(async()=>{throw Error('unnecessary fragment')});
  const results=[{id:'en_b',data},{id:'en_a',data}];
  expect(await resultPaths(results,'FSIC',lookup,()=>true)).toEqual([prefix+'wiki/two/',prefix+'wiki/one/']);
  expect(await resultPaths(results,'202101',lookup,()=>true)).toEqual([prefix+'wiki/two/']);
  expect(data).not.toHaveBeenCalled();
});

it('falls back on unknown IDs, filters numeric false positives and stops replaced queries',async()=>{
  let count=0;
  const results:HitRef[]=Array.from({length:80},(_,i)=>({id:String(i),data:async()=>{
    count++;return {url:'https://example.test/en/'+i,content:'1 23'};
  }}));
  expect(await resultPaths(results,'123',lookup,()=>count===0)).toEqual([]);
  expect(count).toBe(12);
  expect(()=>readLookup({fragments,parts:[]},[],'/material/ja/')).toThrow();
  expect(()=>readLookup({fragments,parts:[]},[{url:'x',program:{id:'d',event:'e',year:'2026',url:'x',key:'k'}}],prefix)).toThrow();
  expect(()=>fragmentRow('fragment/en_bad.pf_fragment',gzipSync('{}'),'/')).toThrow();
});
