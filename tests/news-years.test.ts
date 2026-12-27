import { beforeAll, afterAll, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { history } from '../tools/editorial/history';
import { replayDataset } from '../tools/dataset/replay';
import { fingerprint, writeDataset } from '../tools/dataset/files';
import { publicFiles } from '../tools/editorial/distribution';
import { createTools } from '../tools/knowledge/tools';
import { library } from '../tools/knowledge/library';
import { listing } from '../site/src/lib/records';
import { matches, listParams } from '../site/src/lib/browse';
import { yearBases } from '../site/src/lib/event-filter';

const dir=mkdtempSync(join(tmpdir(),'material-years-'));
let db: ReturnType<typeof library>;
let search: ReturnType<typeof createTools>['call'];
beforeAll(()=>{
  const log=history('.').slice(0,76);
  const state=replayDataset(log);
  const api=join(dir,'api/v1');
  publicFiles(dir,state.edition,[],log);
  writeDataset(api,state,log,'/material',readFileSync(join(api,'archive.json'),'utf8'));
  db=library(api,{revision:76,sha256:fingerprint(readFileSync(join(api,'editions.json'))).sha256});
  search=createTools(db).call;
},60000);
afterAll(()=>rmSync(dir,{recursive:true,force:true}));

test('v76: the site and paged MCP news search agree on both clocks in both languages',()=>{
  const news=db.data.news.map(n=>({
    id:n.id,
    published:db.evidence(n.id,'en')[0].published?.slice(0,4)??'undated',
    events:n.events.map(id=>db.events.get(id)!.on.slice(0,4)),
  }));
  const crossed=news.filter(n=>n.published!=='undated' && n.events.some(y=>y!==n.published));
  expect(news).toHaveLength(196);
  expect(crossed).toHaveLength(11);
  expect(crossed.flatMap(n=>n.events.filter(y=>y!==n.published))).toHaveLength(12);
  expect(news.filter(n=>n.published==='undated').map(n=>n.id).sort()).toEqual(['ics55-news','yanqihu-silicon']);
  const years=new Set(news.flatMap(n=>[n.published,...n.events]));
  for (const lang of ['zh','en'] as const) {
    // Retain the v76 comparison independent of the current edition's new reports.
    const original=new Set(news.map(n=>n.id));
    const rows=listing('news',lang).filter(n=>original.has(n.id));
    expect(rows).toHaveLength(196);
    for (const yearBasis of yearBases) for (const year of years) {
      const scope={year,yearBasis};
      const expected=news.filter(n=>yearBasis==='event'?n.events.includes(year):n.published===year).map(n=>n.id).sort();
      const actual:string[]=[];
      for(let offset=0;offset===0||offset<expected.length;offset+=20){
        const result=search('search',{lang,group:'news',...scope,limit:20,offset});
        expect(result.yearBasis).toBe(yearBasis);
        expect(result.total).toBe(expected.length);
        actual.push(...(result.items as {id:string}[]).map(i=>i.id));
      }
      expect(actual.sort()).toEqual(expected);
      const params=listParams(new URLSearchParams(scope));
      expect(rows.filter(r=>matches(r.meta,params)).map(r=>r.id).sort()).toEqual(expected);
    }
  }
});

test('legacy calls retain event years, publication dates never replace event dates',()=>{
  const args={query:'tt02-fab-news',group:'news',year:'2022'};
  expect(search('search',{group:'news',query:'chipyard-news'}).items).toContainEqual(
    expect.objectContaining({id:'chipyard-news',eventDates:[{id:'chipyard-micro',on:'2020-07',end:'2020-08'}]}));
  const legacy=search('search',args);
  expect(legacy.yearBasis).toBe('event');
  expect(legacy.items).toContainEqual(expect.objectContaining({id:'tt02-fab-news',published:'2023-01-02',
    eventDates:[{id:'tt02-closes',on:'2022-12-02'}]}));
  expect(search('search',{...args,yearBasis:'published'}).items)
    .not.toContainEqual(expect.objectContaining({id:'tt02-fab-news'}));
  expect(()=>search('search',{group:'events',yearBasis:'published',query:'tt01'})).toThrow();
  expect(()=>search('search',{...args,yearBasis:'consulted'})).toThrow();
  expect(search('search',{...args,year:'undated'})).toMatchObject({yearBasis:'event',total:0});
  expect(()=>search('search',{...args,year:'undated',group:'events'})).toThrow();
  expect(()=>search('search',{})).toThrow();
  // The 2024 preview is not the 2025 community announcement.
  const rule={year:'2024',yearBasis:'event',topic:'community',group:'news'};
  expect(search('search',rule).items).not.toContainEqual(expect.objectContaining({id:'librelane-news'}));
  expect(listing('news','zh').filter(n=>matches(n.meta,new URLSearchParams(rule))).map(n=>n.id))
    .not.toContain('librelane-news');
});
