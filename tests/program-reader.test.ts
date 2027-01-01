import {expect,it} from 'vitest';
import {pilot} from './program-fixture';
import {languages} from '../schemas/archive';
import {nameKey,programIndex,programRows,shards} from '../site/src/lib/programs';
import {filterRow,matchFields,selectChunks} from '../site/src/lib/program-search';

const data=structuredClone(pilot.data);
const talks=data.events[0].details!;
talks[0].technical={zh:'嵌入式设计', 'zh-tw':'嵌入式設計', en:'embedded fabric',ja:'組み込みファブリック'};
talks[1].credits![0].affiliation='formerly Efabless';
talks[1].resources=[{kind:'slides',url:'https://example.org/cace',evidence:talks[1].evidence}];
const directory=programIndex(data);

it('preserves the row identity across reverse paths, name changes, languages and missing content',()=>{
  expect(directory.related.get('leo-moser')?.map(r=>r.detail.id)).toEqual(talks.map(t=>t.id));
  expect(directory.related.get('mohamed-gaber')?.length).toBe(1);
  expect(directory.related.get('fabulous')?.[0].detail.id).toBe(talks[0].id);
  const changed=structuredClone(data);
  const talk=changed.events[0].details![0];
  talk.title.en='Renamed';delete talk.summary;delete talk.technical;
  expect(programIndex(changed).paths).toEqual(directory.paths);
  changed.events=[];
  expect(programIndex(changed).paths).toEqual([]);
});

it('does not project unresolved credits onto a known identity',()=>{
  const uncertain=structuredClone(data);
  const credit=uncertain.events[0].details![0].credits![0];
  delete credit.actor;delete credit.identityEvidence;
  const index=programIndex(uncertain);
  const key=nameKey(' LEO  MOSER ');
  expect(index.paths).toContain('names/'+key+'/');
  expect(index.names.get(key)?.pending.map(r=>r.detail.id)).toEqual([talks[0].id]);
  expect(index.related.get('leo-moser')).toHaveLength(2);
  const row=programRows(index,'en').find(r=>r.id===talks[0].id)!;
  expect(matchFields(row.fields,'Leo Moser','en')).toContain('Person');
  expect(filterRow(row,new URLSearchParams('person=leo-moser'),'en')).toBeNull();
});

for(const lang of languages)it('combines fields on one record in '+lang,()=>{
  const rows=programRows(directory,lang);
  const query=(q:string)=>rows.filter(r=>filterRow(r,new URLSearchParams(q),lang)).map(r=>r.id);
  expect(query('person=leo-moser&edition=fsic-2025&year=2025')).toHaveLength(3);
  expect(query('person=mohamed-gaber&topic=FABulous')).toEqual([]);
  expect(query('q=FSiC+2025+Leo+Moser&topic=FABulous')).toEqual([talks[0].id]);
  expect(query('q=Greyhound')).toEqual([talks[0].id]);
  expect(query('q=Greyhound+Mohamed+Gaber')).toEqual([]);
  expect(query('q=LibreLane')).toEqual([talks[2].id]);
  expect(query('year=2024&resource=slides')).toEqual([]);
  expect(query('q=FABulous&resource=slides')).toEqual([]);
  expect(query('resource=slides&org=formerly+Efabless')).toEqual([talks[1].id]);
  for(const term of ['embedded fabric','嵌入式设计','嵌入式設計','組み込みﾌｧﾌﾞﾘｯｸ','fsic-2025-s014'])
    expect(query('q='+encodeURIComponent(term))).toEqual([talks[0].id]);
});

it('pins each shard to a language, year, edition and bounded set of rows',()=>{
  const rows=programRows(directory,'en');
  const large=Array.from({length:100},(_,i)=>({...rows[0],id:'test-'+i}));
  const chunks=shards([...large,{...rows[1],on:'2023-01-01',event:'archive'}],'en',10);
  expect(chunks.map(c=>c.rows.length)).toEqual([48,48,4,1]);
  expect(selectChunks(chunks,new URLSearchParams('year=2023'))).toEqual([chunks.at(-1)]);
  expect(selectChunks(chunks,new URLSearchParams('edition=archive&year=2025'))).toEqual([]);
  expect(shards(large,'zh',10)[0].key).not.toBe(chunks[0].key);
  expect(shards(large,'en',11)[0].key).not.toBe(chunks[0].key);
});
