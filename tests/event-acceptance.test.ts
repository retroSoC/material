import {expect,it} from 'vitest';
import {historicalEdition} from '../tools/editorial/history';
import {acceptance} from '../tools/events/acceptance';

const edition=historicalEdition('.',121);
const {data,wiki}=edition;
const report=acceptance(data,wiki);
it('accounts for every scoped agenda slot once and separates file and entry counts',()=>{
  expect(edition.last?.id).toBe('55c45fc6dd906d40eefbf96d2987690e59cad7ef5c36b66b5840e599f9949795');
  expect(report.editions.map(e=>[e.year,e.entries,e.withTechnical,e.recorded,e.pending])).toEqual([
    [2019,42,37,37,0],[2022,34,29,27,0],[2023,41,38,39,0],
    [2024,59,54,40,6],[2025,57,55,56,8],[2026,63,59,58,0],
  ]);
  for(const e of report.editions) {
    expect(new Set(e.comparison.map(s=>s.id)).size).toBe(e.listed+e.nested);
    expect(e.comparison.filter(s=>s.disposition==='logistics')).toHaveLength(e.excluded);
    expect(e.entries+e.excluded).toBe(e.listed+e.nested);
  }
  expect(report.fsic).toMatchObject({entries:296,abstracts:296,withTechnical:272,objects:850,
    credits:337,pending:14,links:1889,recorded:257,withReachableMaterial:259});
  expect(report.fsic.resources.video).toMatchObject({files:258,entries:257,missing:39});
  expect(report.fsic.resources.code).toMatchObject({unavailable:1,unchecked:303});
  expect(report.byYearAndKind.reduce((n,g)=>n+g.entries,0)).toBe(296);
  expect(report.records.every(r=>r.consulted && r.source && r.evidence.locator)).toBe(true);
});

it('reconciles non-conference samples, distinct origins and trace questions',()=>{
  expect(report.sampleGroups.map(g=>g.entries)).toEqual([5,1,1,5,24]);
  expect(report.samples).toMatchObject({entries:36,abstracts:36,pending:1,objects:16});
  expect(report.objects).toHaveLength(854);
  expect(report.objects.find(o=>o.id==='yosys')?.origins).toEqual(
    expect.arrayContaining(['fsic-2025-s014','yosys-bachelor-2013','cmu-lab-2']));
  expect(report.paths.map(p=>p.path.length)).toEqual([3,5]);
  expect(report.trace).toMatchObject({records:882,edges:2344});
  expect(report.trace.pending).toHaveLength(130);
  expect(report.trace.questions).toContain('yosys-bachelor-2013');
});

it('refuses missing agenda entries, sample substitutions and missing direct translations',()=>{
  const copy=structuredClone(data);
  copy.events.find(e=>e.id==='fsic-2019')!.details!.pop();
  expect(()=>acceptance(copy,wiki)).toThrow(/unaccounted entries/);
  const changed=structuredClone(data);
  changed.events.find(e=>e.id==='chipathon-2022')!.details!.at(-1)!.id='unknown-project';
  expect(()=>acceptance(changed,wiki)).toThrow(/sample inventory/);
  expect(()=>acceptance(data,{...wiki,greyhound:{...wiki.greyhound,ja:''}})).toThrow(/translation greyhound/);
});
