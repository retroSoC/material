import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
import {history} from '../tools/editorial/history';
import {replayDataset} from '../tools/dataset/replay';
import {tapeoutIndex,tapeoutSummary} from '../tools/tapeouts';
import {evidenceIndex} from '../site/src/lib/evidence';
import {queries,relations} from '../site/src/lib/relations';
import {profilesFor,roleKeys} from '../site/src/lib/profiles';
import {matches} from '../site/src/lib/browse';

function subsets<T>(ids:T[]) {
  return ids.reduce<T[][]>((sets,id)=>[...sets,...sets.map(xs=>[...xs,id])],[[]]).slice(1);
}

test('v76 and v80 reproduce every technical intersection, role filter and run', {timeout:60000},()=>{
  const log=history('.');
  const baseline=replayDataset(log.slice(0,76)).edition.data;
  const {edition,reports}=replayDataset(log.slice(0,80));
  expect(edition.last?.sequence).toBe(80);
  for (const {changes} of reports.slice(76,79))
    expect(changes).toEqual({added:[],modified:[],invalidated:[],removed:[]});
  const changes=reports[79].changes;
  expect(changes.added).toHaveLength(8);
  expect(changes.modified).toHaveLength(23);
  expect(changes.removed).toEqual([]);
  expect(edition.data.metrics).toEqual(baseline.metrics);
  // Replay the original function assignments alongside the frozen v76/v80 archives.
  const raw=JSON.stringify({...parse(readFileSync('data/profiles.yaml','utf8')),functionSources:undefined,
    roles:{"pdk":["sky130","gf180mcu","sg13g2","ics55"],"eda":["openlane","librelane","yosys","openroad","magic","xschem","ngspice","ghdl","verilator","coriolis","chateda","autochip-flow","analogcoder"],"ip":["leon","xiangshan","shakti-iris","tinyqv","chip-chat","openrisc","sg13-pll"],"soc":["tinyqv","dtu-teaching","greyhound","basilisk"],"shuttle":["tiny-platform","open-mpw","wafer-space"],"analog":["sg13g2","xschem","ngspice","sg13-pll","analogcoder","tt-sdr"],"hdl":["spade","ghdl","verilator","rtllm","autochip-flow","openllm-rtl"],"ai":["chip-chat","rtllm","openllm-rtl","analogcoder","autochip-flow","chateda"]}});
  const config=parse(raw);
  for (const revision of [76,80]) {
    const data=revision===76?baseline:edition.data;
    const index=evidenceIndex(data,revision);
    const api=relations(data,revision);
    const db=queries(api);
    const options=subsets([...index.byTarget.keys()]);
    expect(options).toHaveLength(revision===76?63:2047);
    for(const ids of options) {
      const direct=data.events.flatMap(e=>{
        const links=e.technologyLinks??[];
        return [...new Set(links.map(t=>t.version))].filter(v=>
          ids.every(id=>links.some(t=>t.version===v&&t.target===id))).map(v=>e.id+'/'+v);
      }).sort();
      expect(index.matching(ids).map(c=>c.event.id+'/'+c.version).sort()).toEqual(direct);
      for(const lang of ['zh','en'] as const)
        expect(db.findCases(ids,lang).map(c=>c.eventId+'/'+c.version).sort()).toEqual(direct);
    }
    const profile=profilesFor(data,raw);
    const combos=subsets(roleKeys);
    expect(combos).toHaveLength(255);
    for(const roles of combos) {
      const filter=new URLSearchParams({role:roles.join(',')});
      const selected=data.entities.filter(p=>matches({text:'',kind:p.kind,roles:profile.byEntity.get(p.id),
        facets:[{year:'undated',projects:[],topics:[],region:'unknown',milestone:false}]},filter));
      expect(selected.map(p=>p.id)).toEqual(data.entities.filter(p=>roles.every(k=>config.roles[k].includes(p.id))).map(p=>p.id));
    }
    expect(data.tapeouts).toHaveLength(56);
    const summary=tapeoutSummary(tapeoutIndex(data));
    expect(summary.measured).toBe(data.metrics.length);
    expect(summary.submissions).toBe(data.metrics.reduce((n,r)=>n+r.value,0));
    for(const t of data.tapeouts) {
      const view=db.compareRuns([t.id,t.id==='tt01'?'tt02':'tt01'],'en').items[0];
      expect(view.progress.map(p=>[p.stage,p.asOf,p.source])).toEqual((t.progress??[]).map(p=>[p.stage,p.asOf,p.source]));
      expect(view.metric?.value).toEqual(data.metrics.find(m=>m.shuttle===t.id)?.value);
    }
  }
});
