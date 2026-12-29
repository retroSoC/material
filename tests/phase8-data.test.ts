import {test,expect} from 'vitest';
import {replay,history} from '../tools/editorial/history';
import {read} from '../tools/editorial/batch';
import {validateArchive,loadArchive} from '../tools/archive';
import {profilesFor} from '../site/src/lib/profiles';
import {relations,queries} from '../site/src/lib/relations';
import {evidenceIndex} from '../site/src/lib/evidence';
import {subjectIndex} from '../site/src/lib/subjects';
import {archiveSchema,trilingualArchiveSchema,languages} from '../schemas/archive';

test('the v82 reference set and the new material stay independently auditable',()=>{
  const base=replay(history('.').slice(0,82)).data;
  const data=replay(history('.').slice(0,99)).data;
  expect(base.news).toHaveLength(196);
  expect(new Set(base.news.flatMap(n=>n.events)).size).toBe(212);
  expect(base.news.flatMap(n=>n.events)).toHaveLength(218);
  expect(data.news).toHaveLength(198);
  expect(data.events).toHaveLength(507);
  expect(data.metrics).toEqual(base.metrics);
  const projects=data.entities.filter(e=>e.kind==='project');
  const config=read('data/profiles.yaml');
  const profile=profilesFor(data,config,true);
  expect(profile.functionSources.size).toBe(24);
  expect(projects.filter(p=>profile.byEntity.has(p.id))).toHaveLength(54);
  expect(projects.filter(p=>p.disclosure?.layers.length)).toHaveLength(62);
  const v89=replay(history('.').slice(0,89)).data;
  const baseline=v89.events.filter(e=>e.location);
  expect(baseline).toHaveLength(71);
  for(const row of baseline) expect(data.events.find(e=>e.id===row.id)?.location).toBe(row.location);
  expect(base.tapeouts.filter(t=>t.progress?.length)).toHaveLength(21);
  expect(data.tapeouts.filter(t=>t.progress?.length)).toHaveLength(23);
  const added=data.tapeouts.flatMap(t=>(t.progress??[]).filter(p=>
    !base.tapeouts.find(b=>b.id===t.id)?.progress?.some(q=>p.stage===q.stage))
    .map(p=>t.id+'/'+p.stage));
  expect(added.sort()).toEqual(['ttgf26a/submitted','ttgf26b/submitted','ttihp25a/fabricated','ttsky25b/returned']);
  const byId=new Map(data.entities.map(p=>[p.id,p]));
  const retro=byId.get('retrosoc')!;
  expect(retro.disclosure?.silicon?.stage).toBe('proposed');
  expect(retro.disclosure?.version).toBe('TT10');
  expect(byId.get('tiny-platform')?.disclosure?.version).toBe('IHP SG13G2 / 2024');
  const sample=data.tapeouts.find(t=>t.id==='ttsky25b')!;
  expect(sample.progress).toContainEqual(expect.objectContaining({stage:'submitted',source:'ttsky25b-handoff',asOf:'2025-11-20'}));
  expect(sample.progress).toContainEqual(expect.objectContaining({stage:'returned',source:'uoft-simproc',sample:'SimProc'}));
  const corrupted=structuredClone(sample);
  corrupted.progress![1].sample='tinyCGRA';
  expect(()=>validateArchive({...data,tapeouts:data.tapeouts.map(t=>t.id===sample.id?corrupted:t)},false,true)).toThrow(/same sample/);
  expect(trilingualArchiveSchema.safeParse(data).success).toBe(true);
  expect(archiveSchema.safeParse(data).success).toBe(false);
  expect(archiveSchema.safeParse(loadArchive()).success).toBe(true);
  const broken=structuredClone(data);
  broken.entities.find(e=>e.id==='retrosoc')!.disclosure!.repository!.revision='a'.repeat(40);
  expect(()=>validateArchive(broken,false,true)).toThrow(/repository evidence/);
  const partial={...data,sources:data.sources.filter(s=>s.id!=='retrosoc-files-p8')};
  expect(profilesFor(partial,config).byEntity.has('retrosoc')).toBe(false);
  expect(()=>profilesFor(partial,config,true)).toThrow();
  expect(subjectIndex(data,evidenceIndex(data,88)).get('xiangshan')?.primary).toContain('xiangshan-forks-1000');
},60000);

test('all current same-version technical intersections agree between the graph and queries',()=>{
  const data=loadArchive(),index=evidenceIndex(data,88);
  const targets=[...index.byTarget.keys()];
  const raw=relations(data,88),service=queries(raw);
  expect(raw.cases).toHaveLength(13);
  expect(raw.cases.flatMap(c=>c.edges)).toHaveLength(24);
  expect(targets).toHaveLength(12);
  const events=data.events.filter(e=>e.technologyLinks);
  for(let n=1;n<2**targets.length;n++){
    const terms=targets.filter((_,i)=>n&(1<<i));
    const direct=events.flatMap(e=>{
      const edges=e.technologyLinks!;
      return [...new Set(edges.map(l=>l.version))].filter(v=>terms.every(t=>
        edges.some(l=>l.version===v&&l.target===t))).map(v=>e.id+'/'+v);
    }).sort();
    expect(index.matching(terms).map(c=>c.event.id+'/'+c.version).sort()).toEqual(direct);
    for(const lang of languages)
      expect(service.findCases(terms,lang).map(c=>c.eventId+'/'+c.version).sort()).toEqual(direct);
  }
},30000);
