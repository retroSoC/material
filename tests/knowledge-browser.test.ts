import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterAll,afterEach,beforeAll,expect,test,vi } from 'vitest';
import { history } from '../tools/editorial/history';
import { replayDataset } from '../tools/dataset/replay';
import { publicFiles } from '../tools/editorial/distribution';
import { fingerprint,writeDataset } from '../tools/dataset/files';
import { library } from '../tools/knowledge/library';
import { createTools } from '../tools/knowledge/tools';
import { buildEngine,createSession } from '../site/src/lib/knowledge/session';
import { readEdition } from '../site/src/lib/read-edition';
import { questions,limits } from './knowledge-phase7';
import { questions as phase6,limits as limits6 } from './knowledge-phase6';
import { cases,edgeCases } from './knowledge-independent';
import { facts,boundaries } from './knowledge-cases';

const dir=mkdtempSync(join(tmpdir(),'knowledge-web-'));
const api=join(dir,'api/v1');
const revision=76;
let call:ReturnType<typeof createTools>['call'];
beforeAll(()=>{
  const log=history('.').slice(0,revision);
  const state=replayDataset(log);
  publicFiles(dir,state.edition,[],log);
  writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'));
  const sha256=fingerprint(readFileSync(join(api,'editions.json'))).sha256;
  call=createTools(library(api,{revision,sha256})).call;
},60000);
afterAll(()=>rmSync(dir,{recursive:true,force:true}));
afterEach(()=>vi.unstubAllGlobals());

function serve(){
  const paths:string[]=[];
  let bytes=0;
  let fail='',retiredAt=0,roots=0;
  vi.stubGlobal('fetch',async(path:string,init:RequestInit)=>{
    expect(init.cache).toBe('no-store');
    expect(init.redirect).toBe('error');
    const key=path.slice(path.indexOf('/api/v1/')+8);
    paths.push(key);
    if (key===fail) return new Response('{}');
    if (key==='editions.json' && ++roots===retiredAt)
      return Response.json({revision:77,available:[77],schemaVersion:1});
    const file=readFileSync(join(api,key));
    bytes+=file.length;
    return new Response(file);
  });
  return {paths,bytes:()=>bytes,fail:(path:string)=>{fail=path},retire:(n:number)=>{retiredAt=roots+n}};
}

test('v76 browser and MCP have identical claims, evidence, scope and top candidates on all 100 pairs',async()=>{
  const server=serve();
  const snapshot=await readEdition(revision,new AbortController().signal);
  expect(server.bytes()).toBeLessThanOrEqual(1_500_000);
  expect(server.paths).toContain('editions/'+revision+'/archive.json');
  expect(()=>call('find_projects',{layer:'rtl',access:'open'})).toThrow(/unavailable/);
  expect(()=>call('compare_projects',{ids:['opentitan','tropic01']})).toThrow(/unavailable/);
  const browser=buildEngine(snapshot);
  for (const lang of ['zh','en'] as const) {
    const pairs=[...facts,...boundaries,...cases,...edgeCases];
    const prompts=[...pairs.map(item=>item.at(lang==='zh'?-2:-1)!),
      ...[...phase6,...limits6,...questions,...limits].map(item=>item[lang])];
    expect(prompts).toHaveLength(100);
    for (const question of prompts) {
      const response=browser.ask(question,lang);
      const plain={...response,claims:response.claims.map(({id,text,revision,evidence})=>({id,text,revision,evidence}))};
      expect(plain,question).toEqual(call('ask',{lang,question}));
      for (const c of response.claims) {
        expect(c.evidence.length).toBeGreaterThan(0);
        expect(c.path).not.toContain(question);
        expect(c.path).toContain('/'+lang+'/');
      }
    }
    expect(questions).toHaveLength(14);
    for (const item of questions){
      const r=browser.ask(item[lang],lang);
      expect(r.status,item[lang]).toBe(item.status);
      for (const fact of item.expected){
        expect(r.candidates.slice(0,3)).toContain(fact.id);
        const c=r.claims.find(c=>c.id===fact.id)!;
        expect(c.text).toContain(fact[lang]);
        expect(c.evidence.map(s=>s.id)).toContain(fact.source);
      }
    }
    expect(limits).toHaveLength(6);
    for (const item of limits) expect(browser.ask(item[lang],lang).status,item[lang]).toBe('insufficient');
  }
  for (const lang of ['zh','en'] as const) {
    const tool=browser.ask(lang==='zh'?'哪些案例同时使用 Yosys 和 OpenROAD？':
      'Which cases use both Yosys and OpenROAD?',lang).claims.find(c=>c.id==='librelane-3')!;
    expect(tool.date).toBeUndefined();
    expect(tool.evidence.map(s=>s.id)).toEqual(['ll-classic-300']);
    const event=browser.ask('librelane-3',lang).claims[0];
    expect(event.date).toBe('2026-03-25');
    expect(event.evidence.map(s=>s.id)).toContain('librelane-3-blog');
  }
  expect(browser.ask('TT02 的 165 和 164 有何区别？','zh').claims[0].path).toMatch(/zh\/tapeouts\/tt02\/$/);
  for(const subject of ['UofT ASIC','多伦多大学 ASIC 团队','tinyCGRA','SimProc','PCS Lite','CV32E40X']) {
    for(const q of [subject+' 的流片与回片时间分别是什么？','When did '+subject+' tape out and when did the chips return?'])
      expect(browser.ask(q,'zh'),q).toMatchObject({status:'insufficient',claims:[]});
  }
  for (const q of ['When did SimProc tape out?', 'SimProc 何时流片？','tinyCGRA 何时回片？',
    'When did PCS Lite chips return?','When did CV32E40X tape out?'])
    expect(browser.ask(q,'en'),q).toMatchObject({status:'insufficient',claims:[]});
  const tt=browser.ask('When did Tiny Tapeout TT02 silicon return?','en');
  expect(tt.status).toBe('qualified');
  expect(tt.claims[0].evidence.map(s=>s.id)).toEqual(['tt02-bench']);
  expect(tt.claims[0].links.map(l=>l.path)).toContainEqual(expect.stringMatching(/\/en\/resources\/\?project=tiny-platform&topic=fabrication#following$/));
  const intersection=browser.ask('Which cases use both Yosys and OpenROAD?','en');
  expect(intersection.claims.flatMap(c=>c.links).map(l=>l.path)).toEqual([expect.stringMatching(/\/en\/landscape\/\?uses=yosys,openroad#technical-links$/)]);
  expect(browser.ask('tinyCGRA 何时流片？','zh').claims[0]?.id).toBe('uoft-two-designs');
  expect(browser.ask('When did SimProc chips return?','en').claims[0]?.id).toBe('simproc-received');
  expect(browser.ask('Greyhound 的流片与回片时间分别是什么？','zh').claims.map(c=>c.id))
    .toEqual(['greyhound-tapeout','greyhound-return']);
  expect(browser.ask('Compare editions 75 and 76','en')).toMatchObject({comparison:{counts:{added:0,modified:0,removed:0,invalidated:0}}});
  expect(browser.ask('Compare editions 63 and 64','en').status).toBe('insufficient');
  for (const q of ['TT02 的 166 和 165 有何区别？','Why do TT02 counts differ between 164 and 172?',
    'TT02 的 165 和 164 分别有多少完成实测？','When did Yanqihu tape out and when did the chips return to customers?'])
    expect(browser.ask(q,'en').status,q).toBe('insufficient');
},30000);

test('coalesce in-flight reads, recheck before reuse, evict on replacement, abort and retry',async()=>{
  const s=serve();
  const engine=createSession(revision);
  const run=()=>engine.ask('Which cases use both OpenROAD and Yosys?','en');
  const archives=()=>s.paths.filter(p=>p.endsWith('/archive.json')).length;
  expect((await Promise.all([run(),run()])).map(r=>r.claims.length)).toEqual([2,2]);
  expect(archives()).toBe(1);
  const before=s.paths.length;
  await run();
  expect(s.paths.slice(before)).toEqual(['editions.json']);
  s.retire(1);
  await expect(run()).rejects.toThrow();
  await run();
  expect(archives()).toBe(2);
  engine.clear();
  s.retire(2);
  await expect(run()).rejects.toThrow();
  s.fail('editions/76/archive.json');
  await expect(run()).rejects.toThrow('Stale file');
  s.fail('');
  const stale=run();
  engine.clear();
  await expect(stale).rejects.toThrow();
  expect((await run()).revision).toBe(76);
  vi.stubGlobal('fetch',()=>Promise.reject(new Error('Offline')));
  await expect(run()).rejects.toThrow('Offline');
});
