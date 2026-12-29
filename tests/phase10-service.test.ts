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
import {buildEngine} from '../site/src/lib/knowledge/session';
import {projectRows,findProjects} from '../site/src/lib/project-index';
import {layers} from '../schemas/archive';
import {accessOptions,matchesProject,projectFacts} from '../site/src/lib/project-facts';

const prompts=[
  ['哪些项目只有部分 RTL 开放？','哪些專案只有部分 RTL 開放？','Which projects have partially open RTL?','answered','core-v-devkit'],
  ['OpenTitan 的 RTL 是否开放？','OpenTitan 的 RTL 是否開放？','Is OpenTitan RTL open?','answered','opentitan'],
  ['TROPIC01 的 RTL 开放状态','TROPIC01 的 RTL 開放狀態','TROPIC01 RTL status','answered','tropic01'],
  ['对比项目 OpenTitan 和 TROPIC01','比較專案 OpenTitan 與 TROPIC01','Compare projects OpenTitan and TROPIC01','answered','opentitan'],
  ['项目筛选 layer=gds access=open role=analog','專案篩選 layer=gds access=open role=analog','Projects layer=gds access=open role=analog','answered','sg13-pll'],
  ['TinyQV 的 RTL 是否开放？','TinyQV 的 RTL 是否開放？','Is TinyQV RTL open?','answered','tinyqv'],
  ['OpenTitan 是否全芯片开源？','OpenTitan 是否全晶片開源？','Is OpenTitan fully open source?','qualified','opentitan'],
  ['TTSKY25b 是否全部交付？','TTSKY25b 是否全部交付？','Was TTSKY25b fully delivered?','qualified','ttsky25b'],
  ['OpenTitan 的 GDS 是否开放？','OpenTitan 的 GDS 是否開放？','Is OpenTitan GDS open?','insufficient','opentitan'],
  ['比较项目 OpenTitan,OpenTitan','比較專案 OpenTitan,OpenTitan','Compare projects OpenTitan,OpenTitan','insufficient',''],
  ['项目筛选 layer=rtl access=fake','專案篩選 layer=rtl access=fake','Projects layer=rtl access=fake','insufficient',''],
  ['比较项目 OpenTitan,missing-xyz','比較專案 OpenTitan,missing-xyz','Compare projects OpenTitan,missing-xyz','insufficient',''],
  ['未知项目 XYZ 的 RTL 是否开放？','未知專案 XYZ 的 RTL 是否開放？','Is missing-xyz RTL open?','insufficient',''],
  ['项目筛选 layer=pdk layer=gds access=open','專案篩選 layer=pdk layer=gds access=open','Projects layer=pdk layer=gds access=open','insufficient',''],
  ['哪些项目只有 RTL 开放？','哪些專案只有 RTL 開放？','Which projects have only open RTL?','insufficient',''],
  ['对比项目 asap7,opentitan','比較專案 asap7,opentitan','Compare projects asap7,opentitan','answered','asap7'],
  ['retroSoC 的 RTL 是否开放？','retroSoC 的 RTL 是否開放？','Is retroSoC RTL open?','answered','retrosoc'],
  ['OpenTitan 是否整颗芯片开源？','OpenTitan 是否整顆晶片開放原始碼？','Is the whole OpenTitan chip open source?','qualified','opentitan'],
] as const;

test('v102 browser and MCP return the same scoped records and citations from signed data',{timeout:90000},async()=>{
  const dir=mkdtempSync(join(tmpdir(),'material-projects-'));
  try{
    const revision=102,log=history('.').slice(0,revision);
    const state=replayDataset(log);
    publicFiles(dir,state.edition,[],log);
    const api=join(dir,'api/v1');
    const file=(path:string)=>readFileSync(join(api,path));
    writeDataset(api,state,log,'/material',file('archive.json').toString(),profileCopy('.'));
    const pin={revision,sha256:fingerprint(file('editions.json')).sha256};
    const reader=openDataset(api,revision);
    const expected=projectRows(state.edition.data);
    expect(reader.projectIndex()).toEqual(expected);
    expect(reader.questions()).toEqual(reader.snapshot());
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
    const verified=await readEdition(revision,signal);
    expect(bytes).toBeLessThanOrEqual(1_500_000);
    expect(paths.filter(path=>path==='editions.json')).toHaveLength(2);
    expect(paths.some(path=>path.endsWith('archive.json'))).toBe(false);
    expect(verified.data).toEqual(reader.snapshot());
    const engine=buildEngine(verified);
    expect(reader.languages).toEqual(['zh','zh-tw','en']);
    expect(()=>call('ask',{question:'OpenTitanとは何ですか？',lang:'ja'})).toThrow();
    for(const row of prompts)for(const [i,lang] of reader.languages.entries()){
      const question=row[i];
      const result=engine.ask(question,lang);
      const plain={...result,claims:result.claims.map(({id,text,revision,evidence})=>({id,text,revision,evidence}))};
      expect(result.status,question).toBe(row[3]);
      expect(plain,question).toEqual(call('ask',{question,lang}));
      if(row[4])expect(result.claims.some(c=>c.id===row[4] && c.evidence.length>0),question).toBe(true);
      else expect(result.claims,question).toEqual([]);
      if(row===prompts[0]){
        expect(result.projectIds).toEqual(['core-v-devkit','tropic01']);
        expect(result.claims[0].links.some(l=>l.path.includes('layer=rtl&access=partial#following'))).toBe(true);
      }
      if(row===prompts[3])expect(result.claims[0].links.some(l=>l.path.includes('compareProjects=')&&l.path.endsWith('#project-compare'))).toBe(true);
      if(row[4]==='retrosoc'){
        expect(result.claims[0].text).toContain('707d40eeca');
        expect(result.claims[0].evidence.map(e=>e.id)).toEqual(expect.arrayContaining(['tt10-post','retrosoc-files-p8']));
      }
      if(row===prompts[6])expect(result.claims[0].text).toContain('UART');
      if(row===prompts[7])expect(result.claims[0].text).toContain('SimProc');
    }
    for(const layer of layers)for(const access of Object.keys(accessOptions)){
      const f={layer,access};
      const all=findProjects(expected,f);
      const matches=state.edition.data.entities.filter(e=>e.kind==='project'&&matchesProject(projectFacts(e),new URLSearchParams(f)));
      expect(all.map(p=>p.id)).toEqual(matches.map(e=>e.id).sort());
      const result=call('find_projects',{...f,limit:20});
      expect(result.items).toEqual(all.slice(0,20));
      expect(result.total).toBe(all.length);
    }
    const ids=['opentitan','tropic01','tinyqv'];
    expect(call('compare_projects',{ids}).items).toEqual(findProjects(expected,{ids}));
    for(const invalid of [[],['opentitan'],['tinyqv','tinyqv'],['opentitan','tt10'],[...ids,'croc']])
      expect(()=>call('compare_projects',{ids:invalid})).toThrow();
    expect(()=>call('find_projects',{layer:'rtl',access:'missing'})).toThrow();
    expect(()=>call('find_projects',{revision:101})).toThrow();
    damage='editions/102/questions.json';
    await expect(readEdition(revision,signal)).rejects.toThrow('Stale');
    const projects='editions/102/projects.json';
    writeFileSync(join(api,projects),'{}');
    expect(()=>library(api,pin)).toThrow(/Integrity/);
  }finally{
    vi.unstubAllGlobals();
    rmSync(dir,{recursive:true,force:true});
  }
});
