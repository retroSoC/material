import {expect,test,vi} from 'vitest';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {history} from '../tools/editorial/history';
import {publicFiles} from '../tools/editorial/distribution';
import {profileCopy} from '../tools/editorial/batch';
import {replayDataset} from '../tools/dataset/replay';
import {fingerprint,writeDataset} from '../tools/dataset/files';
import {openDataset} from '../tools/dataset/reader';
import {library} from '../tools/knowledge/library';
import {createTools} from '../tools/knowledge/tools';
import {readEdition} from '../site/src/lib/read-edition';
import {buildEngine,createSession} from '../site/src/lib/knowledge/session';
import {languages} from '../schemas/archive';
import {designDirectory,selectDesigns} from '../site/src/lib/design-records';

const questions=[
  ['TinyQV 参加了哪个流片批次？','TinyQV 參加了哪個投片批次？','Which run included TinyQV?','TinyQV はどのシャトルに収録されましたか？','answered','ttgf0p2-039-tinyqv'],
  ['TT06 收录了哪些设计？','TT06 收錄了哪些設計？','Which designs are listed on TT06?','TT06 に収録された設計は何ですか？','answered','tt06-910-kianv'],
  ['TTGF0p2 #039 的提交版本','TTGF0p2 #039 的提交版本','TTGF0p2 #039 revision','TTGF0p2 #039 のリビジョン','answered','ttgf0p2-039-tinyqv'],
  ['哪些设计已收到样片？','哪些設計已收到樣片？','Which designs have received samples?','試作チップを受け取った設計はどれですか？','answered','ttsky25b-642-simproc'],
  ['设计筛选 project=kianv stage=tested','設計篩選 project=kianv stage=tested','designs project=kianv stage=tested','設計検索 project=kianv stage=tested','answered','tt06-910-kianv'],
  ['比较设计 ysyx-8-c2,ysyx-8-c3','比較設計 ysyx-8-c2,ysyx-8-c3','Compare designs ysyx-8-c2,ysyx-8-c3','設計比較 ysyx-8-c2,ysyx-8-c3','answered','ysyx-8-c3'],
  ['设计实例 tt06-910-kianv','設計實例 tt06-910-kianv','Design tt06-910-kianv','設計情報 tt06-910-kianv','answered','tt06-910-kianv'],
  ['TT03 #44 的提交版本','TT03 #44 的提交版本','TT03 #44 revision','TT03 #44 のリビジョン','qualified','tt03-44-qtcore-a1'],
  ['retroSoC 是否在 TT10 提交？','retroSoC 是否在 TT10 提交？','Did retroSoC submit to TT10?','retroSoC は TT10 に提出されましたか？','corrected','retrosoc-tt10-intent'],
  ['SimProc 回片是否代表整批交付？','SimProc 回片是否代表整批交付？','Does SimProc receipt mean the whole run was delivered?','SimProcの受領は全数納品を意味しますか？','qualified','ttsky25b-642-simproc'],
  ['设计筛选 run=tt10 stage=submitted','設計篩選 run=tt10 stage=submitted','designs run=tt10 stage=submitted','設計検索 run=tt10 stage=submitted','insufficient',''],
  ['比较设计 ysyx-8-c1,ysyx-8-c1','比較設計 ysyx-8-c1,ysyx-8-c1','Compare designs ysyx-8-c1,ysyx-8-c1','設計比較 ysyx-8-c1,ysyx-8-c1','insufficient',''],
  ['设计筛选 stage=listed stage=tested','設計篩選 stage=listed stage=tested','designs stage=listed stage=tested','設計検索 stage=listed stage=tested','insufficient',''],
  ['设计筛选 project=mini-mosbius stage=tested','設計篩選 project=mini-mosbius stage=tested','designs project=mini-mosbius stage=tested','設計検索 project=mini-mosbius stage=tested','insufficient',''],
  ['设计筛选 project=xiangshan','設計篩選 project=xiangshan','designs project=xiangshan','設計検索 project=xiangshan','insufficient',''],
] as const;

test('four-language design queries, manifests and first-question budgets agree',{timeout:90000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-designs-'));
  try{
    const revision=109,log=history('.').slice(0,revision);
    expect(log).toHaveLength(revision);
    const state=replayDataset(log);
    publicFiles(dir,state.edition,[],log);
    const api=join(dir,'api/v1');
    const file=(path:string)=>readFileSync(join(api,path));
    writeDataset(api,state,log,'/material',file('archive.json').toString(),profileCopy('.'));
    const pin={revision,sha256:fingerprint(file('editions.json')).sha256};
    const reader=openDataset(api,revision);
    const expected=designDirectory(state.edition.data);
    expect(reader.designs()).toEqual(expected);
    reader.verifyAnswers();
    expect(expected.designs).toHaveLength(27);
    expect(expected.designs.flatMap(r=>r.claims)).toHaveLength(28);
    for(const row of expected.designs) {
      expect(expected.byRun[row.run]).toContain(row.id);
      expect(expected.byProject[row.project]).toContain(row.id);
    }
    const {call}=createTools(library(api,pin));
    const paths:string[]=[];
    let bytes=0,damage='';
    vi.stubGlobal('fetch',async(url:string)=>{
      const key=url.split('/api/v1/')[1];
      paths.push(key);
      const value=file(key);
      bytes+=value.length;
      return new Response(key===damage?'{}':value);
    });
    const signal=new AbortController().signal;
    for(const [i,lang] of languages.entries()){
      bytes=0;
      const packet=await readEdition(revision,signal,undefined,lang);
      expect(bytes).toBeLessThanOrEqual(1500000);
      const engine=buildEngine(packet);
      if(lang==='en'){
        const tested=engine.ask('designs stage=tested',lang);
        expect(tested.total).toBe(11);
        expect(tested.note).toContain('first 5 of 11');
        for(const [key,id] of [['SimProc','ttsky25b-642-simproc'],['TT06 ADC','tt-sdr-tt06-adc']]){
          const result=engine.ask('Which runs included '+key+'?',lang);
          expect(result.designIds).toEqual([id]);
          expect(result.designQuery).toEqual('compareDesigns='+id);
        }
        for(const key of ['QTcore-C1','IHP'])
          expect(engine.ask('Which runs included '+key+'?',lang).status).toBe('insufficient');
        expect(engine.ask('Design ysyx-8-c2',lang).designQuery).toEqual('compareDesigns=ysyx-8-c2');
      }
      if(lang==='ja')expect(engine.ask('一生一芯（YSYX） はどのシャトルに収録されましたか？',lang).designIds).toContain('ysyx-8-c1');
      if(lang==='zh-tw')expect(engine.ask('TinyQV RISC-V 系統單晶片 參加了哪個投片批次？',lang).designIds).toEqual(['ttgf0p2-039-tinyqv']);
      for(const row of questions){
        const question=row[i];
        const result=engine.ask(question,lang);
        expect(result.status,question).toBe(row[4]);
        const plain={...result,claims:result.claims.map(({id,designId,text,revision,evidence})=>({id,designId,text,revision,evidence}))};
        expect(plain,question).toEqual(call('ask',{question,lang}));
        if(row[5]){
          expect(result.designIds).toContain(row[5]);
          for(const claim of result.claims){
            expect(claim.path).toContain('#design-'+claim.designId);
            const evidence=expected.designs.find(r=>r.id===claim.designId)!.claims.find(c=>c.event===claim.id)!;
            expect(claim.text).toContain(evidence.note[lang]);
            expect(claim.evidence.map(e=>e.id)).toEqual(expect.arrayContaining(evidence.sources));
          }
        }else expect(result.claims).toEqual([]);
      }
    }
    expect(paths.some(p=>p.endsWith('/archive.json')||p.endsWith('/questions.json'))).toBe(false);
    const session=createSession(revision);
    for(const [i,lang] of languages.entries()){
      await session.ask(questions[0][i],lang);
      const start=paths.length;
      await session.ask(questions[1][i],lang);
      expect(paths.slice(start)).toEqual(['editions.json']);
    }
    damage='editions/109/answers-zh.json';
    await expect(session.ask(questions[0][0],'zh')).rejects.toThrow();
    const example=expected.designs.find(r=>r.id==='tt06-910-kianv')!;
    const left={...example.claims[0],role:'design' as const,stage:'listed' as const};
    const right={...example.claims[1],role:'component' as const,stage:'tested' as const};
    const fixture=[{...example,claims:[left,right]}];
    expect(selectDesigns(fixture,{role:'design',stage:'tested'})).toEqual([]);
    expect(selectDesigns(fixture,{role:'component',stage:'tested'})[0].claims).toEqual([right]);
    for(const f of [{project:'kianv'},{run:'tt06',stage:'tested'},{role:'intent'},{revision:example.revision!}]){
      const {revision:designRevision,...args}=f;
      expect(call('find_designs',{...args,designRevision,limit:20}).items).toEqual(selectDesigns(expected.designs,f));
    }
    const ids=['ysyx-8-c1','ysyx-8-c2'];
    expect(call('compare_designs',{ids}).items).toEqual(selectDesigns(expected.designs,{ids}));
    for(const invalid of [[],['unknown','ysyx-8-c1'],[...ids,ids[0]]])
      expect(()=>call('compare_designs',{ids:invalid})).toThrow();
    const path='editions/109/designs.json';
    writeFileSync(join(api,path),'{}');
    expect(()=>library(api,pin)).toThrow(/Integrity/);
  }finally{vi.unstubAllGlobals();rmSync(dir,{recursive:true,force:true})}
});
