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
import { kitIndex } from '../site/src/lib/profiles';
import { readKits } from '../site/src/lib/kits';

afterEach(()=>vi.unstubAllGlobals());
test('browser and MCP can only consult the current reviewed configuration index', {timeout:60000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-kits-'));
  try {
    const log=history('.').slice(0,80);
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
    const {data,kits}=snapshot;
    expect(kits).toHaveLength(4);
    expect(kits!.flatMap(k=>k.tools)).toHaveLength(5);
    expect(JSON.stringify(kits)).not.toMatch(/"roles"|"runs"|"design"|"steward"/);
    for(const lang of ['zh','en'] as const) {
      const q=lang==='zh'?'OpenLane 支持哪些 PDK？':'Which PDKs does OpenLane support?';
      const a=engine.ask(q,lang);
      expect(a.status).toBe('qualified');
      expect(a.claims.map(c=>c.id)).toEqual(['sky130','gf180mcu']);
      expect(a.claims[1].text).toMatch(/不支持 A 和 B|excludes A and B/);
      expect(a.claims.map(({id,text,revision,evidence})=>({id,text,revision,evidence})))
        .toEqual(call('ask',{lang,question:q}).claims);
      for(const c of a.claims) {
        expect(c.evidence.some(s=>s.id==='openlane-pdk-guide')).toBe(true);
        expect(c.links).toEqual([]);
      }
      expect(call('find_kits',{lang,tool:'openlane'})).toMatchObject({total:2});
      expect(call('find_kits',{lang,kit:'sg13g2'})).toMatchObject({total:1,
        items:[{tools:[{id:'ngspice'},{id:'xschem'}]}]});
      expect(call('find_kits',{lang,kit:'ics55',tool:'yosys'})).toMatchObject({total:1});
      expect(call('find_cases',{lang,targets:['ics55','yosys']})).toMatchObject({total:0});
      expect(engine.ask(lang==='zh'?'ICS55 有哪些工具配置？':'Which tools are documented for ICS55?',lang)
        .claims[0].text).toMatch(/ECC/);
      expect(engine.ask(lang==='zh'?'YSYX-8 使用 Yosys 综合吗？':'Was YSYX-8 synthesized with Yosys?',lang)
        .status).toBe('insufficient');
      expect(buildEngine({...snapshot,kits:[]}).ask(q,lang).status).toBe('insufficient');
    }
    for(const [zh,en] of [
      ['ngspice Rework 14 何时发布？','When was ngspice Rework 14 released?'],
      ['ngspice Rework 140 何时发布？','When was Rework 140 released?'],
      ['ngspice Rework 13 和 15 何时发布？','When were ngspice Rework 13 and 15 released?'],
      ['Silicluster 何时发布？','When was Silicluster released?'],
      ['Frans Skarman 何时发布 Spade？','When did Frans Skarman release Spade?'],
      ['SG13G2 何时流片？','When did SG13G2 tape out?'],
      ['LibreLane 何时流片？','When did LibreLane tape out?'],
      ['FABulous 何时流片？','When did FABulous tape out?'],
      ['CubeSat 团队何时成立？','When did the CubeSat team begin?'],
      ['Open Circuit Design 的第三块芯片何时流片？','When did Open Circuit Design tape out its third chip?'],
    ]) for (const lang of ['zh','en'] as const){
      const question=lang==='zh'?zh:en;
      expect(engine.ask(question,lang),question).toMatchObject({status:'insufficient',claims:[]});
      expect(call('ask',{question,lang}),question).toMatchObject({status:'insufficient',claims:[]});
    }
    for(const [id,zh,en] of [
      ['ngspice-rework-4','ng-spice-rework-4 何时发布？','When was ng-spice-rework-4 released?'],
      ['ngspice-rework-13','ngspice Rework 13 何时发布？','When was ngspice Rework 13 released?'],
      ['ngspice-rework-15','Rework 15 的发布日期是什么？','When was Rework 15 released?'],
      ['ngspice-rework-16','ngspice Rework 16 什么时候发行？','What is the release date of ngspice Rework 16?'],
      ['ngspice-v47','ngspice 47 何时发布？','When was ngspice 47 released?'],
      ['spade-fpl-paper','Spade 论文何时发表？','When was the Spade paper published?'],
      ['silicluster-article','Silicluster 文章何时发表？','When was the Silicluster article published?'],
      ['greyhound-tapeout','Greyhound 何时流片？','When did Greyhound tape out?'],
    ]) for (const lang of ['zh','en'] as const) {
      const question=lang==='zh'?zh:en;
      expect(engine.ask(question,lang),question).toMatchObject({status:'answered',claims:[{id}]});
    }
    const without=(id:string)=>({...data,sources:data.sources.filter(s=>s.id!==id)});
    expect(kitIndex(without('openlane-pdk-guide'),raw).map(k=>k.id)).toEqual(['sg13g2','ics55']);
    const partial=kitIndex(without('ecc-ics-toolchain'),raw);
    expect(partial.find(k=>k.id==='ics55')?.tools).toEqual([]);
    const retired=buildEngine({...snapshot,kits:partial});
    expect(retired.ask('Which PDKs does Yosys support?','en').status).toBe('insufficient');
    for(const lang of ['zh','en'] as const) {
      expect(retired.ask(lang==='zh'?'ICS55 有哪些工具配置？':'Which tools are documented for ICS55?',lang))
        .toMatchObject({status:'insufficient',claims:[]});
      expect(retired.ask(lang==='zh'?'ICS55 有哪些变体？':'Which variants are listed for ICS55?',lang))
        .toMatchObject({status:'qualified',claims:[{id:'ics55'}]});
    }
    expect(()=>readKits(without('ecc-ics-toolchain'),revision,{schemaVersion:1,revision,kits})).toThrow();
    expect(()=>readKits(data,revision,{schemaVersion:1,revision:revision-1,kits})).toThrow();
    writeFileSync(join(api,'editions',String(revision),'kits.json'),'{}');
    expect(()=>library(api,pin)).toThrow(/Integrity mismatch/);
    await expect(readEdition(revision,new AbortController().signal)).rejects.toThrow('Stale file');
  } finally {rmSync(dir,{recursive:true,force:true})}
});
