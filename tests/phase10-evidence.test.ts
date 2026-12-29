import {expect,test} from 'vitest';
import {history,replay} from '../tools/editorial/history';
import {profileCopy} from '../tools/editorial/batch';
import {loadArchive} from '../tools/archive';
import {profilesFor} from '../site/src/lib/profiles';
import {languages,layers} from '../schemas/archive';
import {projectFacts} from '../site/src/lib/project-facts';
import {tapeoutIndex,tapeoutSummary} from '../tools/tapeouts';
import baseline from './phase10-v99.json';

const data=loadArchive();
const profiles=profilesFor(data,profileCopy('.'),true);
const projects=data.entities.filter(e=>e.kind==='project');
const roles:Record<string,string[]>=baseline.roles;
const known=new Map(data.sources.map(s=>[s.id,s]));

test('the remaining 57 gaps and 45 existing profiles have individual four-language decisions',()=>{
  const rows=projects.filter(e=>Object.hasOwn(baseline.projects,e.id));
  expect(rows).toHaveLength(114);
  const groups=[0,0,0,0];
  const prior=rows.flatMap(e=>roles[e.id]??[]);
  expect(prior).toHaveLength(75);
  expect(Object.values(baseline.projects).flatMap(e=>e.layers)).toHaveLength(67);
  for(const project of rows){
    const id=project.id;
    const old=baseline.projects[id as keyof typeof baseline.projects];
    if(!baseline.pilot.includes(id))groups[(roles[id]?0:2)+(old.layers.length?0:1)]++;
    const review=project.projectReview!;
    expect(review,id).toBeDefined();
    const functions=review.functions.map(f=>f.role);
    expect(functions,id).toEqual(profiles.byEntity.get(id)??[]);
    for(const role of roles[id]??[])expect(functions,id).toContain(role);
    const proofs=[review.source,...review.functions.map(f=>f.source),
      ...project.disclosure?.layers.map(l=>l.source)??[]];
    for(const ref of proofs){
      expect(project.sources,id).toContain(ref);
      expect(known.get(ref)?.verification,id).toBe('checked');
    }
    for(const lang of languages){
      expect(review.scope[lang].trim(),id).not.toBe('');
      expect(review.locator[lang].trim(),id).not.toBe('');
    }
    const {levels}=projectFacts(project);
    for(const key of layers)expect(levels[key],id).toBe(
      review.notApplicable?.includes(key)?'na':project.disclosure?.layers.find(l=>l.layer===key)?.access);
  }
  expect(groups).toEqual([45,5,13,39]);
  expect(projects.find(e=>e.id==='montebianco')!.disclosure?.layers).toEqual([]);
  expect(projectFacts(projects.find(e=>e.id==='shakti-iris')!).levels).toMatchObject({isa:'open'});
  expect(projectFacts(projects.find(e=>e.id==='shakti-iris')!).levels.rtl).toBeUndefined();
  expect(projectFacts(projects.find(e=>e.id==='core-v-devkit')!).levels.rtl).toBe('partial');
});

test('11 shuttle packages record evidence dates without inventing manufacturing milestones',{timeout:30000},()=>{
  const log=history('.');
  const previous=replay(log.slice(0,100)).data;
  const beforeCopyEdit=replay(log.slice(0,102)).data;
  const priorRuns=new Map(beforeCopyEdit.tapeouts.map(t=>[t.id,t]));
  const gaps=previous.tapeouts.filter(t=>t.status!=='host'&&!t.progress?.length);
  expect(gaps).toHaveLength(11);
  expect(new Set(gaps.map(t=>t.parent)).size).toBe(5);
  expect(previous.tapeouts.flatMap(t=>t.progress??[])).toHaveLength(32);
  const byId=new Map(data.tapeouts.map(t=>[t.id,t]));
  for(const old of previous.tapeouts){
    const current=byId.get(old.id)!;
    expect(current.parent).toBe(old.parent);
    expect(current.status).toBe(old.status);
    if(old.status==='host')expect(current.progress).toBeUndefined();
    // Check the original text against the historical edition. All subsequent
    // stage facts, dates, sources, sample IDs and both Chinese notes must still match.
    const prior=priorRuns.get(old.id)!;
    for(const item of old.progress??[])expect(prior.progress).toContainEqual(item);
    for(const item of prior.progress??[]){
      const updated=current.progress!.find(p=>p.stage===item.stage && p.source===item.source)!;
      expect(updated,old.id).toBeDefined();
      const {en,ja,...otherTranslations}=updated.note;
      expect(ja.trim(),old.id).not.toBe('');
      expect(en.trim(),old.id).not.toBe('');
      expect(otherTranslations).toEqual({zh:item.note.zh,'zh-tw':item.note['zh-tw']});
      expect({...updated,note:otherTranslations}).toEqual({...item,note:otherTranslations});
    }
  }
  for(const gap of gaps){
    const run=byId.get(gap.id)!;
    const first=run.progress![0];
    expect(first.stage).toBe('submitted');
    expect(first.asOf).toBe(known.get(first.source)?.published);
    const release=run.sources.map(s=>known.get(s)!).find(s=>s.url.includes('/releases/tag/tapeout-'))!;
    expect(release.url).toMatch(/^https:\/\/github.com\/TinyTapeout\/tinytapeout-/);
    if(run.id!=='ttihp26b'){
      expect(first.source).toBe(release.id);
      for(const lang of languages)expect(first.note[lang]).toContain(release.url.split('/').at(-1));
    }else expect(known.get(first.source)?.url).toContain('/ttihp26b-closes/');
  }
  expect(data.tapeouts.filter(t=>t.progress?.length).length).toBeGreaterThanOrEqual(34);
  expect(data.metrics).toHaveLength(31);
  for(const m of previous.metrics)expect(data.metrics).toContainEqual(m);
  expect(tapeoutSummary(tapeoutIndex(data)).submissions).toBe(5568);
  expect(byId.get('tt10')?.status).toBe('cancelled');
  expect(byId.get('ttsky25b')?.progress?.find(p=>p.stage==='returned')?.sample).toBe('SimProc');
});
