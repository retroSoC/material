import { expect, test } from 'vitest';
import { history, replay } from '../tools/editorial/history';
import { coverage, evidenceIndex } from '../site/src/lib/evidence';
import { selection } from '../site/src/lib/selections';
import { tapeoutSummary } from '../tools/tapeouts';

const baseline = replay(history('.').slice(0,70)).data;
const index = evidenceIndex(baseline,70);
const tools = ['yosys','openroad'];

test('reproduce edition 70 from the ledger, including technology targets and source precision', () => {
  expect(coverage(index)).toMatchObject({
    revision:70, cases:5, edges:10, relations:{'uses-tool':6,'uses-pdk':1,'implements-isa':3},
    tapeouts:{records:56, measured:31, submissions:5568, gaps:{submissions:['ecos-55-first']}},
  });
  expect(index.matching(tools).map(c=>c.event.id)).toEqual(['librelane-3','basilisk-release']);
  expect(index.matching([...tools,'risc-v']).map(c=>c.event.entity)).toEqual(['basilisk']);
  expect(index.matching(['risc-v']).find(c=>c.event.entity==='croc')?.event.on).toBe('2025-02');
  const [first] = index.matching(['ics55']);
  expect(first.event.shuttle).toBe('ecos-55-first');
  expect(first.edges[0].citations[0]).toMatchObject({id:'ecos-results',grade:expect.any(String)});
});

function sample() {
  const data = structuredClone(baseline);
  const event = data.events.find(e=>e.id==='basilisk-release')!;
  data.events=[event];
  return {data,event,links:event.technologyLinks!};
}

test('related participants alone are never dependencies',()=>{
  const {data,event} = sample();
  event.related=tools;
  delete event.technologyLinks;
  expect(evidenceIndex(data,1).matching(tools)).toEqual([]);
});

test('no joins across versions or events of the same project',()=>{
  const {data,event,links} = sample();
  links[1].version='v2';
  data.events.push({...event,id:'other',technologyLinks:[{...links[1],version:links[0].version}]});
  const result=evidenceIndex(data,1);
  expect(result.matching(['yosys'])).toHaveLength(1);
  expect(result.matching(['openroad'])).toHaveLength(2);
  expect(result.matching(tools)).toEqual([]);
});

test('collapse repeated edges while retaining distinct citations',()=>{
  const {data,event,links}=sample();
  const other=data.sources.find(s=>s.id!==links[0].source)!;
  event.sources.push(other.id);
  links.push(links[0],{...links[0],source:other.id});
  const [item]=evidenceIndex(data,1).matching(tools);
  expect(item.edges).toHaveLength(3);
  expect(item.edges[0].citations.map(s=>s.id)).toEqual([links[0].source,other.id]);
});

test('rebuild without withdrawn sources, targets and runs',()=>{
  const {data,links}=sample();
  data.sources=data.sources.filter(s=>s.id!==links[0].source);
  expect(evidenceIndex(data,1).matching(tools)).toEqual([]);
  const partial=evidenceIndex({...baseline,entities:baseline.entities.filter(e=>e.id!=='ics55'),tapeouts:[]},2);
  expect(partial.matching(['ics55'])).toEqual([]);
  expect(selection(new URLSearchParams('compare=tt01'),'compare',new Set(partial.runs.keys()),3).unavailable).toBe(true);
});

test('bound ID selections and count only measured submissions once',()=>{
  const picked=selection(new URLSearchParams('compare=tt01,tt01,mpw7,missing&compare=tt02,tt10'),'compare',new Set(index.runs.keys()),3);
  expect(picked).toEqual({ids:['tt01','mpw7','tt02'],duplicate:true,unavailable:true,excess:true});
  const summary=(...ids:string[])=>tapeoutSummary(ids.map(id=>index.runs.get(id)!));
  expect(summary('tt01','mpw7','tt01').submissions).toBe(152);
  expect(summary(...picked.ids).submissions).toBe(317);
  expect(summary('ecos-55-first','tt10').submissions).toBeNull();
});
