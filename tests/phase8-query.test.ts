import { afterEach, expect, test, vi } from 'vitest';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { history } from '../tools/editorial/history';
import { publicFiles } from '../tools/editorial/distribution';
import { fingerprint,writeDataset } from '../tools/dataset/files';
import { replayDataset } from '../tools/dataset/replay';
import { library } from '../tools/knowledge/library';
import { createTools } from '../tools/knowledge/tools';
import { buildEngine } from '../site/src/lib/knowledge/session';
import { readEdition } from '../site/src/lib/read-edition';
import { questions8,boundaries8,baseline82 } from './knowledge-phase8';


afterEach(()=>vi.unstubAllGlobals());
test('v82 object filters, evidence, questions, supplementary file integrity', {timeout:60000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-kits-'));
  try {
    const log=history('.').slice(0,82);
    const state=replayDataset(log);
    const revision=log.length;
    const api=join(dir,'api/v1');
    publicFiles(dir,state.edition,[],log);
    const raw=readFileSync('data/profiles.yaml','utf8');
    writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'),raw);
    const pin={revision,sha256:fingerprint(readFileSync(join(api,'editions.json'))).sha256};
    const {call}=createTools(library(api,pin));
    let bytes=0;
    vi.stubGlobal('fetch',async(path:string)=>{
      const file=readFileSync(join(api,path.split('/api/v1/')[1]));
      bytes+=file.length;
      return new Response(file);
    });
    const snapshot=await readEdition(revision,new AbortController().signal);
    expect(bytes).toBeLessThanOrEqual(1500000);
    const engine=buildEngine(snapshot);
    const {data,subjects}=snapshot;
    expect(subjects?.length).toBe(184);
    for(const lang of ['zh','en'] as const){
      for(const [zh,en,count,id,source] of questions8) {
        const question=lang==='zh'?zh:en;
        const result=engine.ask(question,lang);
        const plain={...result,claims:result.claims.map(({id,text,revision,evidence})=>({id,text,revision,evidence}))};
        expect(plain,question).toEqual(call('ask',{question,lang}));
        expect(result.status,question).toBe('answered');
        expect(result.total,question).toBe(count);
        expect(result.claims.find(c=>c.id===id)?.evidence.some(s=>s.id===source),question).toBe(true);
      }
      for(const [zh,en] of boundaries8){
        const question=lang==='zh'?zh:en;
        const result=engine.ask(question,lang);
        expect(result.status,question).toBe(question.includes('TT10')?'corrected':'insufficient');
        expect(call('ask',{question,lang}).status).toBe(result.status);
      }
      for(const [entity,sets] of Object.entries(baseline82)){
        for(const scope of ['primary','related'] as const){
          const items=call('list_events',{entity,scope,lang,limit:20}).items as {id:string}[];
          expect(items.map(i=>i.id).sort()).toEqual(sets[scope]);
        }
        expect(call('search',{lang,entity,group:'news'}).total).toBe(sets.reports.length);
      }
    }
    for(const [label,id,total] of [['Tiny Tapeout','tiny-platform',92],['tiny-tapeout','tiny-tapeout',2],['Tiny Tapeout 01','tiny-tapeout',2]] as const)
      for (const q of ['How many events involve '+label+'?','与 '+label+' 相关的事件有多少个？'])
        expect(engine.ask(q,'en'),q).toMatchObject({subject:{entity:id,scope:'all'},total});
    for(const [id,label] of [['tiny-tapeout','tiny-tapeout'],['tiny-platform','Tiny Tapeout']]) {
      // Remove the named entry and its events. Its surviving near-name
      // must not acquire a claim, candidate or follow link.
      const entities=data.entities.filter(p=>p.id!==id);
      const events=data.events.filter(e=>e.entity!==id && !e.related?.includes(id));
      const news=data.news.filter(n=>n.events.every(i=>events.some(e=>e.id===i)));
      const retired=buildEngine({...snapshot,subjects:undefined,data:{...data,entities,events,news}});
      for(const q of ['How many events involve '+label+'?','与 '+label+' 相关的事件有多少个？'])
        expect(retired.ask(q,'en'),q).toMatchObject({status:'insufficient',claims:[],candidates:[]});
    }
    for(const name of ['SimProc','tinyCGRA','PCS Lite','CV32E40X','TT10']){
      for(const question of ['How many events involve '+name+'?','与 '+name+' 相关的事件有多少个？'])
        expect(engine.ask(question,'en'),question).toMatchObject({status:'insufficient',claims:[]});
    }
    for(const id of ['Yosys','OpenROAD','RISC-V','LibreLane']) {
      const question=id+' 是哪些案例实际使用的工艺？';
      expect(call('ask',{question}),question).toMatchObject({status:'insufficient',claims:[]});
    }
    expect(call('search',{group:'entities',kind:'project',roles:['ip','soc']}).total).toBeGreaterThan(0);
    expect(()=>call('search',{group:'news',entity:'ecos',project:'yosys'})).toThrow();
    expect(()=>call('list_events',{scope:'related'})).toThrow();
    expect(()=>call('list_events',{entity:'removed-entry'})).toThrow();
    expect(buildEngine({...snapshot,subjects:undefined}).ask('How many events involve ECOS?','en').total).toBe(12);
    const file=join(api,'editions',String(revision),'subjects.json');
    writeFileSync(file,'{}');
    expect(()=>library(api,pin)).toThrow(/Integrity mismatch/);
    await expect(readEdition(revision,new AbortController().signal)).rejects.toThrow('Stale file');
    expect(data.revision).toBe(82);
  }finally{rmSync(dir,{recursive:true,force:true})}
});

test('verified v89 scope distinguishes code snapshots, proposals and one returned sample',{timeout:60000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-scope-'));
  try {
    const log=history('.').slice(0,89);
    expect(log).toHaveLength(89);
    const state=replayDataset(log);
    const api=join(dir,'api/v1');
    publicFiles(dir,state.edition,[],log);
    writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'),readFileSync('data/profiles.yaml','utf8'));
    const pin={revision:89,sha256:fingerprint(readFileSync(join(api,'editions.json'))).sha256};
    const db=library(api,pin), {call}=createTools(db);
    vi.stubGlobal('fetch',async(path:string)=>new Response(readFileSync(join(api,path.split('/api/v1/')[1]))));
    const engine=buildEngine(await readEdition(89,new AbortController().signal));
    for(const [id,scope] of [['retrosoc','TT10'],['tiny-platform','IHP SG13G2 / 2024']]){
      const versions=db.trail([id],'en').rows.find(r=>r.id===id)!.versions;
      expect(versions[0]).toBe(scope);
      expect(versions[1]).toMatch(/ @ [a-f0-9]{40}$/);
      expect(versions).toHaveLength(2);
    }
    for(const [lang,q] of [
      ['zh','TTSKY25b 全部芯片何时回片？'],['en','When did tinyCGRA TTSKY25b chips arrive?'],
      ['zh','TTSKY25b 的 PCS Lite 何时回片？'],['en','When did all TTSKY25b chips arrive?'],
    ] as const){
      expect(engine.ask(q,lang)).toMatchObject({status:'insufficient',claims:[]});
      expect(call('ask',{lang,question:q})).toMatchObject({status:'insufficient',claims:[]});
    }
    for(const [lang,q] of [
      ['zh','TTSKY25b 有回片证据吗？'],['en','When did SimProc TTSKY25b chips arrive?'],
      ['zh','TTSKY25b SimProc 何时回片？'],['en','Is there evidence of TTSKY25b silicon return?'],
    ] as const) {
      const a=engine.ask(q,lang);
      expect(a.status,q).toBe('qualified');
      expect(a.claims[0].text).toContain('SimProc');
      expect(a.claims[0].evidence.map(s=>s.id)).toEqual(['uoft-simproc']);
      expect(call('ask',{lang,question:q})).toMatchObject({status:'qualified',claims:[{id:'ttsky25b'}]});
    }
    expect(call('find_cases',{lang:'en',targets:['yosys','openroad']})).toMatchObject({total:4});
    expect(call('list_events',{lang:'zh',entity:'openroad',scope:'related'})).toMatchObject({total:9});
  }finally{rmSync(dir,{recursive:true,force:true})}
});
