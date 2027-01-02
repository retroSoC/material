import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {preview} from 'astro';
import {chromium,type Browser} from '@playwright/test';
import {languages,type Language} from '../../schemas/archive';
import {save} from '../editorial/translation';
import {baseline} from './audit';
import {openDataset} from '../dataset/reader';
import {groups} from '../editorial/batch';

const questions={
  zh:'TT01 有多少个投稿项目？','zh-tw':'TT01 有多少件投稿？',
  en:'How many projects were submitted to TT01?',ja:'TT01 の応募件数は何件ですか？',
};

async function cold(browser:Browser,base:string,revision:number,lang:Language,query:string){
  const page=await browser.newPage({viewport:{width:1320,height:940}});
  try {
    const errors:string[]=[],api:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Pagefind does most reads in a worker. The window's resource timeline
    // alone would silently count the loader but omit the actual index.
    const searchPaths:string[]=[];
    const isSearch=(path:string)=>/\/search\.json$|\/pagefind\/|\/program-index\//.test(path);
    page.context().on('request',r=>{
      const path=new URL(r.url()).pathname;
      if(path.includes('/api/v1/'))api.push(path);
      if(isSearch(path))searchPaths.push(path);
    });
    page.on('worker',worker=>void worker.evaluate(()=>performance.setResourceTimingBufferSize(4096)));
    await page.goto(base+lang+'/');
    assert.equal((await page.locator('footer small').innerText()).trim(),'v'+revision);
    await page.evaluate(()=>{
      performance.setResourceTimingBufferSize(4096);
      const observer=new MutationObserver(()=>{
        if(document.querySelector('#lookup [data-engine=pagefind]')) {
          performance.mark('results-ready');
          observer.disconnect();
        }
      });
      observer.observe(document.querySelector('#lookup')!,{subtree:true,attributes:true,attributeFilter:['data-engine']});
      document.querySelector('.launch-search')!.addEventListener('click',()=>performance.mark('search-open'),{once:true});
    });
    await page.locator('.launch-search').click();
    await page.locator('#lookup-query').fill(query);
    await page.locator('#lookup [data-engine=pagefind]').waitFor({timeout:15000});
    const elapsedMs=await page.evaluate(()=>Math.round(performance.measure('search','search-open','results-ready').duration));
    const paths=await page.evaluate(()=>{
      const paths:string[]=[];
      const pager=document.querySelector<HTMLElement>('.lookup-pages');
      const next=pager?.querySelector<HTMLButtonElement>('button:last-of-type');
      do{
        const rows=Array.from(document.querySelectorAll<HTMLAnchorElement>('#lookup li a'),a=>a.pathname);
        if(!rows.length||paths.includes(rows[0]))throw Error('Broken search pagination');
        paths.push(...rows);
        if(!pager||pager.hidden||!next||next.disabled)break;
        next.click();
      }while(true);
      return paths;
    });
    assert(paths.some(p=>p?.endsWith('/wiki/'+query.toLowerCase()+'/')),query+' missing');
    assert.deepEqual(api,[],'Search prefetched API responses');
    const timing=()=>performance.getEntriesByType('resource').map(item=>{
      const r=item as PerformanceResourceTiming;
      return {path:new URL(r.name).pathname,decoded:r.decodedBodySize,wire:r.transferSize};
    });
    const resources=await Promise.all([page.evaluate(timing),...page.workers().map(w=>w.evaluate(timing))]);
    const search=resources.flat().filter(r=>isSearch(r.path));
    assert.deepEqual(search.map(r=>r.path).sort(),searchPaths.sort(),'Incomplete search measurements');
    assert.equal(search.filter(r=>r.path.endsWith('/search.json')).length,1);
    const fragments=search.filter(r=>r.path.includes('/pagefind/fragment/'));
    if(revision===122){
      assert.equal(fragments.length,0,'Mapped results downloaded individual fragments');
      assert.equal(search.filter(r=>r.path.includes('/program-index/')).length,1);
    }else assert(fragments.length>0);
    assert(search.every(r=>r.decoded>0));
    await page.locator('#ask-mode').click();
    assert.deepEqual(api,[]);
    await page.locator('#ask-query').fill(questions[lang]);
    await page.locator('#ask-query').press('Enter');
    const answer=page.locator('[data-claim=tt01-projects]');
    await answer.waitFor({timeout:24000});
    assert.match(await answer.innerText(),/152/);
    const requests=(await page.evaluate(timing)).filter(r=>r.path.includes('/api/v1/'));
    assert.equal(requests.length,api.length);
    assert.equal(requests.filter(r=>r.path.endsWith('/editions.json')).length,2);
    const firstAnswerBytes=requests.reduce((n,r)=>n+r.decoded,0);
    assert(firstAnswerBytes>0 && firstAnswerBytes<=1_500_000);
    assert.deepEqual(errors,[]);
    return {revision,lang,query,elapsedMs,requests:search.length,bytes:search.reduce((n,r)=>n+r.decoded,0),
      transfer:search.reduce((n,r)=>n+r.wire,0),firstAnswerBytes,paths,search,api:requests};
  } finally {await page.close();}
}

const roots=process.argv.slice(2);
assert.equal(roots.length,2,'Supply v116/v121 or v121/v122 signed bundle directories');
const browser=await chromium.launch();
try {
  const output=[];
  const bundles=roots.map(root=>baseline(resolve(root)));
  const [old,current]=bundles;
  const sameScope=old.revision===121;
  assert.deepEqual(bundles.map(b=>b.revision),sameScope?[121,122]:[116,121]);
  const urls=new Set(current.pages);
  assert(old.pages.every((p:string)=>urls.has(p)),'Missing historical page');
  for(const group of groups) {
    const ids=new Set(current.records[group]);
    assert(old.records[group].every((id:string)=>ids.has(id)),'Lost records in '+group);
  }
  for (const [i,path] of roots.entries()) {
    const outDir=resolve(path);
    const {revision,pages,searches}=bundles[i];
    const reader=openDataset(resolve(outDir,'api/v1'),revision);
    assert.deepEqual(reader.questions(),reader.snapshot());

    const server=await preview({outDir,server:{host:'127.0.0.1',port:4488+i},logLevel:'error'});
    try {
      const base='http://127.0.0.1:'+server.port+'/material/';
      const rows=[];
      for(const lang of languages)for(const query of ['Greyhound','LibreLane','FSiC']) {
        const row=await cold(browser,base,revision,lang,query);
        assert.equal(row.firstAnswerBytes,searches.find(s=>s.lang===lang)!.firstAnswerBytes);
        rows.push(row);
        console.log(revision,lang,query,row.elapsedMs,row.requests,row.bytes,row.transfer,row.firstAnswerBytes);
      }
      output.push({revision,pages:pages.length,identity:bundles[i].identity,searches,rows});
    } finally {await server.stop();}
  }
  if(sameScope) assert.deepEqual(output[1].rows.map(r=>r.paths),output[0].rows.map(r=>r.paths),
    'Changed result membership, pagination or ranking');
  save('.cache/event-catalog/'+(sameScope?'search-122':'measure')+'.json',JSON.stringify(output,null,2)+'\n');
} finally {await browser.close();}
