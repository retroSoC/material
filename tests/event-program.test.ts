import { writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { pilotProof } from '../tools/events/pilot';
import { loadArchive, validateArchive } from '../tools/archive';
import { catalog, compare } from '../tools/dataset/contract';
import { read, revisions } from '../tools/editorial/batch';
import { issue, replay, reviewForm } from '../tools/editorial/history';
import { candidates } from '../tools/editorial/review';
import { readingCopy } from '../tools/editorial/reading-copy';
import { applyTranslation, translation } from '../tools/editorial/translation';
import { auditPrograms, readPrograms } from '../tools/events/audit';
import { extract, programs, reconcile } from '../tools/events/program';
import { fixture } from './editorial-fixture';

const batch = 'fsic-2025-program';
const editions = readPrograms();
// Public agenda metadata and synthetic copy only. Tests do not read local drafts.
const archive = loadArchive();
const entities = archive.entities.filter(e=>['fsic','leo-moser','mohamed-gaber','greyhound','fabulous'].includes(e.id));
const records = ['fsic-2025','place-fsic-2025','fsic-germany-program',
  ...entities.flatMap(e=>[e.id,...e.sources])];
const details = editions[4].items.filter(item=>item.credit?.includes('Leo Moser')).map(item=>{
  const evidence = {source:'fsic-germany-program',locator:item.id};
  const copy = {zh:'测试', 'zh-tw':'測試', en:'Test', ja:'テスト'};
  const people = item.credit!.includes('Mohamed Gaber') ? ['leo-moser','mohamed-gaber'] : ['leo-moser'];
  return {
    id:item.id, kind:item.kind, originalTitle:item.title, on:item.on, start:item.time, section:item.section,
    title:copy, summary:copy, summaryEvidence:evidence, technical:copy, technicalEvidence:evidence,
    status:'listed', evidence, credits:people.map(actor=>({actor,role:'speaker',
      name:entities.find(e=>e.id===actor)!.name.en,evidence,identityEvidence:evidence})),
    links:item.title.includes('Greyhound') ? [{target:'fabulous',relation:'uses',evidence:{source:'greyhound-fsic',locator:'Abstract'}}] : [],
  };
});
const pilot = pilotProof(archive,{batch:{name:batch,records:[...new Set(records)]},event:'fsic-2025',sources:[],details});

describe('program evidence', () => {
  it('uses the complete edition register while keeping logistics and absence separate', () => {
    const rows = auditPrograms(pilot.data, editions);
    expect(rows.map(r=>[r.year,r.listed,r.nested,r.logistics.length])).toEqual([
      [2019,56,0,14],[2022,44,0,10],[2023,49,0,8],[2024,55,16,12],[2025,71,0,14],[2026,79,0,16],
    ]);
    expect(rows[3].todo).toContain('fsic-2024-s042-f');
    expect(rows[3].todo).toContain('fsic-2024-s001-c');
    expect(rows[4].matched).toEqual(['fsic-2025-s014','fsic-2025-s037','fsic-2025-s057']);
    expect(editions[3].status).toBe('tentative');
    const overlap = editions[1].items.filter(i=>i.on==='2022-07-08' && i.time==='13:30-14:00');
    expect(overlap).toHaveLength(2);
    expect(overlap.filter(i=>i.absent)).toHaveLength(1);
    expect(editions[4].items.find(i=>i.kind==='panel')?.moderator).toContain('Panos');
  });

  it('matches identical entries once even on the same source and queues edits without guessing identity', () => {
    const edition = editions[4];
    expect(reconcile(edition,edition.items.map(({id,...item})=>item)).review).toEqual([]);
    const changed = structuredClone(edition.items).map(({id,...item})=>item);
    changed[0].time = '7:30';
    changed.push(changed[1]);
    const diff = reconcile(edition,changed);
    expect(diff.review).toEqual([changed[0],changed[1]]);
    expect(diff.unmatched).toEqual([edition.items[0].id]);
    const duplicate = structuredClone(editions);
    duplicate[0].items.push(duplicate[0].items[0]);
    expect(()=>programs.parse(duplicate)).toThrow(/duplicate program/);
  });

  it('extracts the linked title rather than an affiliation and rejects unexpected formats', () => {
    const html = '<script>var x={"wgRevisionId":234}</script><div class="mw-parser-output">' +
      '<h2>Final program</h2><h3>July 2, Wednesday</h3><h4>Design</h4>' +
      '<ul><li>9:30, A and B (<a href="https://example.com">Lab</a>), ' +
      '<a href="/index.php?title=Demo">Demo</a> (lightning talk)</li></ul><h2>Practical information</h2></div>';
    expect(extract(html,2025).items).toEqual([{title:'Demo',kind:'lightning',section:'Design',
      on:'2025-07-02',time:'9:30',credit:'A and B (Lab)',link:'https://wiki.f-si.org/index.php?title=Demo'}]);
    expect(()=>extract(html.replace('9:30','TBA'),2025)).toThrow(/Unrecognized/);
    expect(()=>extract(html.replace('Final program','Missing'),2025)).toThrow(/boundaries/);
  });

  it('reads the trailing tutorial marker separately from the 2019 byline', () => {
    const html = '<script>var x={"wgRevisionId":3109}</script><div class="mw-parser-output">' +
      '<h2>Conference program</h2><h3>March 16, Saturday</h3><h4>Back-end design</h4>' +
      '<ul><li>13:30-14:30, Jean-Paul Chaput, <a href="/index.php?title=Demo">Demo</a>, ' +
      '<a href="https://example.com">LIP6</a>, (Tutorial)</li></ul><h2>Practical information</h2></div>';
    expect(extract(html,2019).items[0]).toMatchObject({title:'Demo',kind:'tutorial',credit:'Jean-Paul Chaput, LIP6'});
    expect(editions[0].items.find(s=>s.id==='fsic-2019-s054')?.kind).toBe('tutorial');
  });

  it('rejects unrecognized detail IDs even if the series prefix is misspelled', () => {
    const data = structuredClone(pilot.data);
    data.events[0].details![0].id = 'fsci-2025-s014';
    expect(()=>auditPrograms(data,editions)).toThrow(/Unmatched FSiC details: fsci-2025-s014/);
  });

  it('rejects schedule drift and a detail in the wrong edition', () => {
    const data=structuredClone(pilot.data);
    data.events[0].details![0].start='13:40';
    expect(()=>auditPrograms(data,editions)).toThrow(/changed agenda/);
    data.events[0].id='fsic-2022';
    expect(()=>auditPrograms(data,editions)).toThrow(/Unmatched/);
  });
});

describe('four-language event details', () => {
  it('retains joint speakers and shared sources but rejects duplicate IDs, missing evidence and false identities', () => {
    const data = structuredClone(pilot.data);
    const details = data.events[0].details!;
    expect(details[2].credits?.map(c=>c.actor)).toEqual(['leo-moser','mohamed-gaber']);
    expect(details.filter(d=>d.credits?.some(c=>c.actor==='leo-moser'))).toHaveLength(3);
    const [a] = details;
    details.push(a);
    expect(()=>validateArchive(data)).toThrow(/unique four-language/);
    details.pop();
    a.on='2025-07-05';
    expect(()=>validateArchive(data)).toThrow(/outside parent/);
    a.on='2025-07-02';
    a.credits![0].actor='greyhound';
    expect(()=>validateArchive(data)).toThrow(/unknown credited/);
    delete a.credits![0].actor;
    expect(()=>validateArchive(data)).toThrow(/identity needs/);
    delete a.credits![0].identityEvidence;
    expect(()=>validateArchive(data)).not.toThrow();
    a.links![0].evidence.source='no-such-proof';
    expect(()=>validateArchive(data)).toThrow(/checked event evidence/);
  });

  it('supports an agenda-only item with explicit limitations and separate text revisions', () => {
    const snapshot=structuredClone(pilot);
    const entry=snapshot.data.events[0].details![0];
    const before=revisions(snapshot);
    entry.technical!.ja+='。';
    const after=revisions(snapshot);
    expect(after.ja).not.toBe(before.ja);
    expect({...after,ja:before.ja}).toEqual(before);
    expect(readingCopy(snapshot,reviewForm(snapshot,0))).toContain('detail.fsic-2025-s014.technical');
    delete entry.summary;
    expect(()=>validateArchive(snapshot.data)).toThrow(/orphaned/);
    delete entry.summaryEvidence;
    delete entry.technical;
    delete entry.technicalEvidence;
    expect(()=>validateArchive(snapshot.data)).toThrow(/explain missing/);
    entry.limitations=entry.title;
    expect(()=>validateArchive(snapshot.data)).not.toThrow();
  });

  it('invalidates the parent when a directly linked project changes', () => {
    const before = catalog({...pilot,legacy:false});
    const after=structuredClone(pilot);
    after.wiki.fabulous.en+=' revised';
    expect(compare(before,catalog({...after,legacy:false})).invalidated).toContain('events/fsic-2025');
  });

  it('round trips isolated translations, then withdraws and re-reviews in a disposable fixture', () => {
    const f=fixture();
    try {
      // Stage the proposed batch only in this fresh disposable workspace.
      for (const [group,records] of Object.entries(pilot.data))
        writeFileSync(f.path('data/'+group+'.yaml'),stringify(records,{lineWidth:0}));
      const records=Object.values(pilot.data).flat().map(row=>row.id);
      writeFileSync(f.path('editorial/batches.yaml'),stringify([{name:batch,records}]));
      const file=translation(f.root,'fsic-2025','ja');
      const draft=parse(read(file));
      const field='detail.fsic-2025-s014.title';
      draft.target[field]+='（改訂）';
      writeFileSync(file,stringify(draft));
      applyTranslation(f.root,'fsic-2025','ja');
      expect(f.snapshot(batch).data.events[0].details![0].title.ja).toBe(draft.target[field]);
      f.decide(batch);
      const first=issue(undefined,candidates(f.root,replay([]),[batch],'Fixture program'));
      const second=issue(first,{kind:'withdraw',target:'greyhound-fsic',editor:'Fixture',reason:'Check withdrawal'});
      const removed=replay([first,second]);
      expect(removed.data.events).toEqual([]);
      expect(()=>candidates(f.root,removed,[batch],'Stale')).toThrow();
      f.decide(batch,'approve',removed);
      const third=issue(second,candidates(f.root,removed,[batch],'Fresh fixture review'));
      expect(replay([first,second,third]).data.events[0].details).toHaveLength(3);
    } finally { f.cleanup(); }
  },30000);
});
