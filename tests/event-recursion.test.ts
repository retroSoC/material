import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect,it} from 'vitest';
import {languages} from '../schemas/archive';
import {loadArchive,validateArchive} from '../tools/archive';
import {programIndex,programRows,nameKey} from '../site/src/lib/programs';
import {filterRow} from '../site/src/lib/program-search';
import {programGraph,readingPaths} from '../site/src/lib/program-graph';
import {resumeTrace,trace,traceCatalog} from '../tools/events/trace';

const data=loadArchive(),index=programIndex(data);
const get=(id:string)=>index.items.get(id)!.detail;
const catalog=traceCatalog(data);

it('keeps five design IDs and test scopes separate from the submission',()=>{
  const designs=index.byEvent.get('ecos-first-results')!;
  expect(designs).toHaveLength(5);
  for(const [id,slot] of Object.entries({'ysyx-8-c1':'SoC3','ysyx-8-c2':'SoC1','ysyx-8-c3':'SoC2','ecos-t1':'SoC6','ecos-t2':'Ana1'})){
    const d=get('first-run-'+id);
    expect(d.evidence).toEqual({source:'ecos-results',locator:expect.stringContaining(slot)});
    expect(d.relatedEvents?.[0].event).toBe('ecos-first-gds');
    expect(index.related.get('ecos-first-gds')?.some(s=>s.detail===d)).toBe(true);
    expect(d.on).toBe('2026-09-22');
  }
  expect(index.related.get('ysyx')?.some(s=>s.detail.id==='first-run-ecos-t2')).toBe(false);
  expect(get('first-run-ecos-t2').summary!.en).toContain('only the standalone PLL');
  expect(get('first-run-ysyx-8-c3').summary!.en).toContain('SoC4');
  expect(get('first-run-ysyx-8-c1').summary!.en).not.toContain('anomalies');
});

it('distinguishes bibliography, contest units and course terms',()=>{
  const thesis=get('yosys-bachelor-2013');
  expect(thesis.on).toBe('2013');
  expect(thesis.credits?.[0]).toMatchObject({name:'C. Wolf',affiliation:'Vienna University of Technology'});
  expect(index.names.get(nameKey('C. Wolf'))?.pending.map(s=>s.detail.id)).toContain(thesis.id);
  expect(index.related.get('fsic-org-tu-wien')?.some(s=>s.detail===thesis)).toBe(true);
  const counts=get('chipathon-2022-counts').counts!;
  expect(counts.map(c=>[c.unit,c.value,c.evidence.source])).toEqual([
    ['submissions',54,'pico-timeline'],['teams',22,'pico-timeline'],['seats',8,'pico-timeline'],
  ]);
  const listed=index.byEvent.get('chipathon-2022')!.filter(s=>s.detail.status==='catalogued');
  expect(listed).toHaveLength(22);
  for(const {detail} of listed){
    expect(detail.evidence.locator).toContain('projects/'+detail.id.split('-').at(-1));
    expect(detail.credits).toBeUndefined();
  }
  expect(get('cmu-fall-workshop').on).toBe('2022');
  expect(get('cmu-spring-course').summaryEvidence?.source).toBe('cmu-ece-story');
  expect(get('cmu-spring-course').credits?.[0]).toMatchObject({actor:'anish-singhani',identityEvidence:{source:'cmu-ece-story'}});
  expect(get('cmu-lab-5')).toMatchObject({kind:'experiment',on:'2023',evidence:{source:'cmu-labs'}});
});

it('finds a unique entry from each group in every language',()=>{
  for(const lang of languages) {
    const rows=programRows(index,lang);
    for(const [params,id] of [
      ['edition=ecos-first-results&topic=Ana1+PLL','first-run-ecos-t2'],
      ['year=2013&org=fsic-org-tu-wien&project=yosys&q=Wolf','yosys-bachelor-2013'],
      ['edition=chipathon-2022&year=2022&topic=54+22+8','chipathon-2022-counts'],
      ['edition=cmu-course&year=2023&project=cocotb','cmu-lab-5'],
      ['edition=librelane-3&year=2026&project=sg13cmos5l','librelane-30-chip'],
    ])expect(rows.filter(r=>filterRow(r,new URLSearchParams(params),lang)).map(r=>r.id)).toEqual([id]);
  }
});

it('rejects duplicate units, dangling evidence and unsupported projections',()=>{
  const bad=structuredClone(data);
  const directory=programIndex(bad);
  const counts=directory.items.get('chipathon-2022-counts')!.detail.counts!;
  counts[0].unit='teams';
  counts[0].evidence={source:'cmu-labs',locator:'unrelated'};
  directory.items.get('fsic-2025-s057')!.detail.links!.push(get('librelane-30-chip').links![1]);
  expect(()=>validateArchive(bad)).toThrow(/distinct units/);
  expect(()=>validateArchive(bad)).toThrow(/expected checked event evidence/);
  expect(()=>validateArchive(bad)).toThrow(/invalid component subject/);
});

it('preserves the assertion direction and source at every hop, even when reading backwards',()=>{
  const graph=programGraph(index);
  const paths=readingPaths(graph);
  expect(paths.map(r=>r.path.map(e=>[e.from,e.to,e.evidence.source]))).toEqual([
    [['fsic-2025-s014','greyhound','greyhound-fsic'],['greyhound','yosys','greyhound-fsic'],
     ['yosys-bachelor-2013','yosys','yosys-bibliography']],
    [['fsic-2025-s057','librelane','fsic-librelane-future'],['librelane-30-chip','librelane','librelane-3-blog'],
     ...['sg13g2','sg13cmos5l','gf180mcu'].map(t=>['librelane-30-chip',t,'librelane-3-blog'])],
  ]);
  for(const e of paths.flatMap(r=>r.path)){
    expect(graph.get(e.to)).toContain(e);
    expect(graph.get(e.from)).toContain(e);
  }
  expect(graph.get('fsic-2025-s057')?.some(e=>e.relation==='supports')).toBe(false);
  expect(graph.get('greyhound')?.some(e=>e.from==='yosys-bachelor-2013')).toBe(false);
  graph.delete('librelane-30-chip');
  expect(readingPaths(graph).map(r=>r.root)).toEqual(['fsic-2025-s014']);
});

it('resumes after interruption, terminates cycles, preserves multiple origins and reopens changed evidence',()=>{
  const dir=mkdtempSync(join(tmpdir(),'program-trace-')),file=join(dir,'progress.json');
  try{
    const partial=resumeTrace(data,{limit:2},file);
    expect(partial.report.pending.length).toBeGreaterThan(0);
    const resumed=resumeTrace(data,{},file);
    expect(resumed.report).toEqual(trace(catalog).report);
    const saved=readFileSync(file,'utf8');
    expect(resumeTrace(data,{},file).expanded).toEqual([]);
    expect(readFileSync(file,'utf8')).toBe(saved);
    const all=trace(catalog,{depth:9999},resumed.report);
    expect(all.report.pending).toEqual([]);
    expect(new Set(all.report.records.map(r=>r.id)).size).toBe(all.report.records.length);
    expect(all.report.records.find(r=>r.id==='yosys-bachelor-2013')?.questions).toContain('identity: C. Wolf');
    const origins=all.report.edges.filter(e=>e.to==='yosys').map(e=>e.evidence.source);
    expect(origins).toEqual(expect.arrayContaining(['greyhound-fsic','yosys-bibliography','cmu-labs']));
    const edited=structuredClone(data);
    edited.sources.find(s=>s.id==='yosys-bibliography')!.consulted='2027-01-01';
    const updated=trace(traceCatalog(edited),{depth:9999},all.report);
    expect(updated.reopened).toContain('yosys-bachelor-2013');
    expect(updated.reopened).not.toContain('librelane-30-chip');
    expect(updated.report.edges).toHaveLength(all.report.edges.length);
    const roots=['cmu-course'];
    resumeTrace(data,{roots,depth:1,limit:1},file);
    expect(resumeTrace(data,{},file).report).toEqual(trace(catalog,{roots,depth:1}).report);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
