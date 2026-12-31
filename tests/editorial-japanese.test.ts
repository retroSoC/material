import { expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { writeFileSync } from 'node:fs';
import { groups, read, revisions } from '../tools/editorial/batch';
import { history, issue, replay, checkDecision } from '../tools/editorial/history';
import { candidates } from '../tools/editorial/review';
import { applyTranslation, translation } from '../tools/editorial/translation';
import { replayDataset } from '../tools/dataset/replay';
import { fixture } from './editorial-fixture';

it('replays the trilingual chain and permits only a complete, independently reviewed Japanese migration',()=>{
  const f=fixture({withHistory:true});
  try {
    // Simulate the actual v105 -> v106 translation. The current drafts also
    // contain later factual corrections, which cannot be part of this step.
    // Only the disposable fixture receives the historical inputs.
    const log=history(f.root);
    const prior=log.slice(0,105);
    const migration=replay(log.slice(0,106));
    expect(migration.last?.sequence).toBe(106);
    for(const group of groups)
      writeFileSync(f.path('data/'+group+'.yaml'), JSON.stringify(migration.data[group]));
    const members=[...migration.active.values()].map(({snapshot})=>({
      name:snapshot.name,records:groups.flatMap(group=>snapshot.data[group].map(row=>row.id)),
    }));
    writeFileSync(f.path('editorial/batches.yaml'),JSON.stringify(members));
    for(const [id,article] of Object.entries(migration.wiki))
      for(const [lang,body] of Object.entries(article))
        writeFileSync(f.path('content/wiki/'+id+'/'+lang+'.md'),String(body)+'\n');
    const state=replay(prior);
    expect(state.last?.id).toBe('5ee1d6e1fede375d548e6861094a97f848ca6bd1325be07c6a34dbf95b54ea13');
    expect(state.trilingual).toBe(true);
    expect(state.wiki.xiangshan).not.toHaveProperty('ja');
    const packet=f.snapshot('tt01');
    const old=state.active.get('tt01')!;
    expect(()=>checkDecision(packet,0,old.review)).toThrow('stale review (ja)');
    expect(()=>issue(state.last,prior.at(-1)!.action)).toThrow(/ja/);
    const names=f.decideAll(state);
    expect(()=>candidates(f.root,state,['tt01'],'Partial')).toThrow('every active batch');
    const action=candidates(f.root,state,names,'Simulated Japanese edition');
    const full=issue(state.last,action);
    const built=replayDataset([...prior,full]);
    expect(built.reports.at(-1)?.changes).toEqual({added:[],modified:[],removed:[],invalidated:[]});
    expect(built.edition.trilingual).toBe(false);
    expect(built.edition.active.size).toBe(names.length);
    for(const [key,row] of built.edition.active){
      const previous=state.active.get(key)!;
      const actual=revisions(row.snapshot);
      const prior=revisions(previous.snapshot);
      for(const lang of ['zh','zh-tw','en','facts'] as const){
        expect(actual[lang],key).toBeTruthy();
        expect(actual[lang],key).toEqual(prior[lang]);
      }
      expect(row.review.versions).toMatchObject({ja:expect.stringMatching(/^[a-f0-9]{64}$/)});
      expect(row.review.checks).toMatchObject({ja:true});
    }
    const receipt=structuredClone(built.edition.active.get('tt01')!.review);
    expect(()=>checkDecision(packet,receipt.base,{...receipt,checks:{...receipt.checks,ja:false}})).toThrow(/checks: ja/);
  }finally{f.cleanup()}
},120000);

it('edits only Japanese and rejects a stale translation packet',()=>{
  const f=fixture();
  try{
    const before=revisions(f.snapshot('tt01'));
    const file=translation(f.root,'tiny-tapeout','ja');
    const p=parse(read(file));
    expect(p.context.reference.en.body).toBeTruthy();
    expect(p.context.reference['zh-tw'].body).toBeTruthy();
    p.target.body+='\n\nテスト用。';
    writeFileSync(file,stringify(p));
    applyTranslation(f.root,'tiny-tapeout','ja');
    const after=revisions(f.snapshot('tt01'));
    expect(after.ja).not.toEqual(before.ja);
    expect({...after,ja:before.ja}).toEqual(before);
    const next=translation(f.root,'tiny-tapeout','ja');
    writeFileSync(f.path('content/wiki/tiny-tapeout/en.md'),'Revised text');
    expect(()=>applyTranslation(f.root,'tiny-tapeout','ja')).toThrow(/stale/);
    expect(read(next)).toBeTruthy();
  }finally{f.cleanup()}
},30000);
