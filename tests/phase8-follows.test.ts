import {expect,test} from 'vitest';
import {createHash} from 'node:crypto';
import {digest} from '../tools/editorial/batch';
import {history,replay} from '../tools/editorial/history';
import {archive,profiles} from '../site/src/lib/catalog';
import {landscape,inLandscape} from '../site/src/lib/landscape';
import {roleKeys} from '../site/src/lib/functions';
import {matches as wiki} from '../site/src/lib/browse';
import {listing} from '../site/src/lib/records';
import {feedItems,matches,parseRules,caseCount,advance} from '../site/src/lib/follows';
import {followRequest} from '../site/src/lib/follow-links';

test('a bilingual reading baseline migrates once without masking corrections or withdrawals', {timeout:60000}, () => {
  // Use the byte-order-sensitive hash stored by the actual browser, not the sorted catalog digest.
  const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const rules = parseRules([{ project: 'tiny-tapeout', topic: '' }]);
  const log = history('.');
  const before = replay(log.slice(0, 97));
  // Test the actual language migration separately from subsequent English corrections.
  const migrated = replay(log.slice(0, 98)).data;
  const old = feedItems(before.data, 'en', hash);
  const previous = advance(undefined, 97, old, rules);
  const id = 'tt01-on-mpw7';
  expect(previous.seen[id]).toBeTruthy();
  const items = feedItems(migrated, 'zh-tw', hash);
  const current = advance(previous, 98, items, rules);
  expect(current.updates).toEqual({added:[], corrected:[], withdrawn:[]});
  expect(current.seen[id]).not.toBe(previous.seen[id]);
  expect(advance(current, 99, feedItems(migrated, 'zh', hash), rules).updates.corrected).toEqual([]);
  const edited = feedItems(archive, 'en', hash);
  expect(advance(previous, log.length + 1, edited, rules).updates.corrected).toContain(id);
  expect(advance(current, log.length + 1, edited, rules).updates.corrected).toContain(id);
  const unread = { ...previous, updates: { ...previous.updates, added: [id] } };
  expect(advance(unread, 98, items, rules).updates.added).toEqual([id]);
  const evidence = structuredClone(migrated);
  evidence.sources.find(source => source.id === 'tt01-report')!.published = '2022-09-05';
  expect(advance(previous, 98, feedItems(evidence, 'zh-tw', hash), rules).updates.corrected).toContain(id);
  const translated = structuredClone(migrated);
  translated.news.find(report => report.id === id)!.title['zh-tw'] += '（修訂）';
  expect(advance(current, 99, feedItems(translated, 'en', hash), rules).updates.corrected).toContain(id);
  expect(advance(previous, 98, items.filter(item => item.id !== id), rules).updates.withdrawn).toContain(id);
});

test('every project function intersection agrees with the wiki, including no classification',()=>{
  const directory=landscape(archive,profiles.byEntity);
  const rows=listing('wiki','zh').filter(r=>r.meta.kind==='project');
  for (let mask=0;mask<256;mask++) {
    const role=mask?roleKeys.filter((_,i)=>mask&(1<<i)).join(','):'unclassified';
    const p=new URLSearchParams({role});
    const actual=directory.filter(r=>inLandscape(r.meta,p)).map(r=>r.project.id);
    expect(actual.sort()).toEqual(rows.filter(r=>wiki(r.meta,p)).map(r=>r.id).sort());
  }
});

test('a rule needs one occurrence and one version, preserving update and withdrawal behavior',()=>{
  const items=feedItems(archive,'zh',digest);
  const targets=['yosys','openroad'];
  const rules=parseRules([{uses:targets},{uses:[...targets].reverse()},{entity:'risc-v',scope:'related'}]);
  expect(rules).toHaveLength(2);
  expect(caseCount(items,targets)).toBe(4);
  expect(caseCount(items,[...targets,'risc-v'])).toBe(1);
  const basilisk=items.find(i=>i.id==='basilisk-paper-news')!;
  expect(matches(basilisk,rules)).toBe(true);
  const split={...basilisk,conditions:[{projects:[],topics:[],cases:targets.map(t=>({event:'same',version:t,targets:[t]}))}]};
  expect(matches(split,[rules[0]])).toBe(false);
  const first=advance(undefined,1,items,rules);
  const next=advance(first,2,feedItems(archive,'en',digest),rules);
  expect(next.updates).toEqual({added:[],corrected:[],withdrawn:[]});
  const corrected=advance(next,3,items.map(i=>i===basilisk?{...i,hash:'new'}:i),rules);
  expect(corrected.updates.corrected).toEqual([basilisk.id]);
  expect(advance(corrected,4,items.filter(i=>i!==basilisk),rules).updates.withdrawn).toEqual([basilisk.id]);
  for (const query of ['uses=yosys,missing','uses=yosys&scope=related','entity=risc-v&scope=bad',
    'uses=yosys,yosys','entity=risc-v&topic=eda','uses=','entity=risc-v&entity=risc-v'])
    expect(followRequest(new URLSearchParams(query),[],['eda'],['risc-v'],targets)).toBeNull();
  expect(()=>parseRules([{uses:targets,project:'yosys'}])).toThrow();
});
