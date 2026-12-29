import { beforeAll, expect, test } from 'vitest';
import type { DesignLink } from '../schemas/archive';
import { digest } from '../tools/editorial/batch';
import { compareInventory, designAudit, fromHistory, frozenBaseline, inventory } from '../tools/design-audit';

const baseline = frozenBaseline();
let signed: ReturnType<typeof fromHistory>;

// A later correction or withdrawal changes the comparison, never this input.
beforeAll(() => { signed = fromHistory(102); }, 90_000);

test('the v102 public inventory reproduces the signed history including evidence IDs', () => {
  expect(baseline.revision).toBe(102);
  expect(signed.historyId).toBe(baseline.historyId);
  expect(signed.contentHash).toBe(baseline.contentHash);
  const {current, delta} = designAudit(signed);
  expect(current).toEqual(baseline.inventory);
  expect(current.counts).toEqual({
    projects:114, runs:56, cases:13, edges:24, silicon:26,
    withoutSubjectRun:22, withSubjectRun:4, missingProcessSource:18, missingProcess:1,
    commitIds:5, shuttleEvents:42, designInstances:0, designStatements:0, projectsWithDesignLinks:0,
  });
  for (const key of ['projects','runs','shuttleEvents','technicalEvents','pins'] as const)
    expect(delta[key]).toEqual({added:[],removed:[],modified:[]});
  expect(() => designAudit({...signed, historyId:'0'.repeat(64)})).toThrow(/frozen/);
  expect(() => designAudit({...signed, contentHash:'0'.repeat(64)})).toThrow(/frozen/);
  expect(() => designAudit({data:signed.data, revision:102, contentHash:signed.contentHash,
    archiveSha256:'0'.repeat(64)})).toThrow(/frozen/);
});

test('every original candidate, process gap and pinned submission remains identifiable', () => {
  const {candidates,inventory:original}=baseline;
  expect(candidates).toEqual({
    A:["tinyqv","mini-mosbius","uoft-asic","iitd-neuro","vco-analog-agent","aion","tt-sdr","retrosoc","ysyx","ecos-factory-ip"],
    B:["tiny-platform","tiny-tapeout","jku-gallery-project","kianv","chipalooza","greyhound","sg13-pll","open-mpw","opensusi","wafer-space"],
    C:["basilisk","chip-chat","core-v-devkit","croc","dtu-teaching","ieda","shakti-iris","tropic01","utfsm-rv","xiangshan","opentitan"],
  });
  const all=Object.values(candidates).flat();
  expect(new Set(all).size).toBe(31);
  expect(all.sort()).toEqual([...original.withSubjectRun,...original.withoutSubjectRun,
    'tinyqv','tt-sdr','jku-gallery-project','kianv','opentitan'].sort());
  expect(original.withSubjectRun).toEqual(['retrosoc','tiny-platform','tiny-tapeout','ysyx']);
  expect(original.missingProcessSource).toEqual([
    'tt01','tt02','tt03','tt04','tt05','tt06','tt07','tt08','tt09','ttgf0p2','ttgf0p3',
    'ttihp0p2','ttihp25a','ttihp25b','ttihp26a','ttsky25a','ttsky25b','ttsky26a',
  ]);
  expect(original.missingProcess).toEqual(['tt10']);
  expect(original.pins.map(row=>row.projects).flat().sort()).toEqual(
    ['iitd-neuro','mini-mosbius','tinyqv','uoft-asic','vco-analog-agent']);
  const sources=new Set(signed.data.sources.map(row=>row.id));
  for(const item of original.pins){
    expect(sources.has(item.id)).toBe(true);
    expect(item.url).toMatch(/\/blob\/[a-f0-9]{40}\/projects\/.+\/commit_id\.json$/);
    expect(item.designs).toEqual([]);
  }
  expect(original.projects.find(p=>p.id==='tinyqv')).toMatchObject({
    technicalEvents:['tinyqv-gf02'],subjectRuns:[],designs:[],pins:['tinyqv-039-pin'],
  });
  expect(original.projects.find(p=>p.id==='retrosoc')).toMatchObject({
    silicon:{stage:'proposed'},subjectRuns:['tt10'],designs:[],
  });
  expect(original.runs.find(r=>r.id==='tt10')?.status).toBe('cancelled');
  expect(original.runs.find(r=>r.id==='ttsky25b')?.progress).toContainEqual(
    expect.objectContaining({stage:'returned',sample:'SimProc'}));
});

test('two events can support a single design without changing old relationships or the run metric', () => {
  const data=structuredClone(signed.data);
  const name={zh:'示例','zh-tw':'範例',en:'Example',ja:'例'};
  const link:DesignLink={id:'design-example',project:'tiny-tapeout',run:'tt01',
    role:'design',stage:'listed',entry:'003',sources:['tt01-report'],name,note:name};
  const first=data.events.find(e=>e.id==='tt01-opens')!;
  const second=data.events.find(e=>e.id==='tt01-closes')!;
  first.designLinks=[link];
  second.designLinks=[{...link,stage:'submitted'}];
  const before=digest(data.metrics);
  const next=inventory(data,103);
  const delta=compareInventory(next);
  expect(next.counts).toMatchObject({designInstances:1,designStatements:2,projectsWithDesignLinks:1});
  expect(next.projects.find(p=>p.id==='tiny-tapeout')?.designs).toEqual(['design-example']);
  expect(next.runs.find(r=>r.id==='tt01')?.designs).toEqual(['design-example']);
  expect(next.designs.map(row=>row.entry)).toEqual(['003','003']);
  expect(next.designs.map(row=>row.event).sort()).toEqual(['tt01-closes','tt01-opens']);
  expect(next.cases).toEqual(baseline.inventory.cases);
  expect(next.shuttleEvents).toEqual(baseline.inventory.shuttleEvents);
  expect(delta.projects.modified).toEqual(['tiny-tapeout']);
  expect(delta.runs.modified).toEqual(['tt01']);
  expect(digest(data.metrics)).toBe(before);
});

test('a later evidence supplement and a removed project do not erase the original gap or candidate', () => {
  const data=structuredClone(signed.data);
  const run=data.tapeouts.find(t=>t.id==='tt01')!;
  run.processSource='tt01-report';
  data.entities=data.entities.filter(p=>p.id!=='tinyqv');
  data.events=data.events.filter(e=>e.entity!=='tinyqv');
  data.sources=data.sources.filter(s=>s.id!=='tinyqv-039-pin');
  const current=inventory(data,103);
  const delta=compareInventory(current);
  expect(delta.addedProcessEvidence).toEqual(['tt01']);
  expect(delta.projects.removed).toEqual(['tinyqv']);
  expect(delta.technicalEvents.removed).toEqual(['tinyqv-gf02']);
  expect(delta.pins.removed).toEqual(['tinyqv-039-pin']);
  expect(delta.candidates).toContainEqual({id:'tinyqv',group:'A',present:false,originalRuns:[],designs:[]});
  expect(current.counts.missingProcessSource).toBe(17);
  expect(baseline.inventory.missingProcessSource).toContain('tt01');
  expect(baseline.inventory.counts.projects).toBe(114);
});
