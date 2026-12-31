import {history,replay} from '../tools/editorial/history';
import {expect,test} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {parse,stringify} from 'yaml';
import {loadArchive,validateArchive} from '../tools/archive';
import {fixture} from './editorial-fixture';
import {applyTranslation,translation} from '../tools/editorial/translation';
import {revisions} from '../tools/editorial/batch';
import {evidenceIndex} from '../site/src/lib/evidence';
import {relations,queries} from '../site/src/lib/relations';

test('contribution actors, direct citations, attribution and translations must remain paired',()=>{
  const data=loadArchive();
  const event=data.events.find(e=>e.id==='tt-sdr-demo')!;
  const [demo,mixer]=event.contributions!;
  expect([demo.actor,mixer.actor]).toEqual(['sylvain-munaut','kolos-koblasz']);
  expect(mixer.role.en).toContain('mixer');
  expect(event.sources).toContain(mixer.source);
  for(const bad of [
    [{...demo,actor:'tiny-platform'}],[{...demo,actor:'mohamed-gaber'}],
    [{...demo,source:'tt01-report'}],[demo,demo],
    [{...demo,role:{zh:demo.role.zh}}],
  ]) {
    expect(()=>validateArchive({...data,events:data.events.map(e=>e===event?{...e,contributions:bad}:e)})).toThrow();
  }
});

test('role translation touches only its language fingerprint and cannot replace the actor',()=>{
  const f=fixture();
  try {
    const before=revisions(f.snapshot('open-processes'));
    const file=translation(f.root,'tt-sdr-demo','en');
    const work=parse(readFileSync(file,'utf8'));
    expect(work.context.source['role.kolos-koblasz']).toContain('混频器');
    work.target['role.sylvain-munaut']+=' Test.';
    work.target['role.other']='Injection';
    writeFileSync(file,stringify(work));
    expect(()=>applyTranslation(f.root,'tt-sdr-demo','en')).toThrow(/unexpected/);
    delete work.target['role.other'];
    writeFileSync(file,stringify(work));
    applyTranslation(f.root,'tt-sdr-demo','en');
    const after=revisions(f.snapshot('open-processes'));
    expect(after.en).not.toEqual(before.en);
    expect({...after,en:before.en}).toEqual(before);
  } finally {f.cleanup()}
},30000);

test('technical cases and stage bounds retain exact targets and batch evidence',{timeout:30000},()=>{
  const archive=replay(history('.').slice(0,80)).data;
  const index=evidenceIndex(archive,80);
  const db=queries(relations(archive,80));
  const ids=(...targets:string[])=>index.matching(targets).map(c=>c.event.id);
  expect(ids('gf180mcu','librelane')).toContain('tinyqv-gf02');
  expect(ids('sky130','librelane')).toContain('dtu-soc');
  expect(ids('sg13g2','fabulous')).toContain('greyhound-tapeout');
  expect(ids('ics55','yosys')).toEqual([]);
  for(const id of ['ttihp0p2','ttihp25a','ttihp25b','ttihp26a','ttsky25a','ttsky25b','ttsky26a','ttgf0p2','ttgf0p3']){
    const run=db.compareRuns([id,'tt02'],'en').items[0];
    expect(run.progress).toContainEqual(expect.objectContaining({
      stage:'submitted',source:id+'-directory',asOf:'2026-12-27',
    }));
    expect(run.evidence.some(s=>s.id===id+'-directory')).toBe(true);
  }
});
