import {describe,it,expect,vi} from 'vitest';
import {languages} from '../schemas/archive';
import {readAnswerTable,firstTableEdition} from '../site/src/lib/answer-table';
import {answerPacket,unpackQuestions} from '../site/src/lib/question-snapshot';
import {readEdition} from '../site/src/lib/read-edition';
import {buildEngine} from '../site/src/lib/knowledge/session';
import {subjectRows} from '../site/src/lib/subject-file';
import {profilesFor} from '../site/src/lib/profiles';
import {loadArchive,readWiki} from '../tools/archive';
import {groups,profileCopy} from '../tools/editorial/batch';
import {fingerprint} from '../tools/dataset/files';
import {parentAnswers} from '../tools/dataset/contract';
import type {Snapshot} from '../site/src/lib/knowledge/library';

const data=loadArchive();
const contents=readWiki(data);
const revision=firstTableEdition;
const updatedAt='2027-01-01T00:00:00.000Z';
const stamp={revision,updatedAt};
const src:Snapshot={...data,...stamp,
  versions:Object.fromEntries(groups.flatMap(g=>data[g].map(r=>[r.id,stamp]))),
  wiki:Object.fromEntries(data.entities.map(e=>[e.id,Object.fromEntries(
    languages.map(l=>[l,contents[e.id+'/'+l+'.md']]))])) as Snapshot['wiki']};
const subjects=subjectRows(data,revision,profilesFor(data,profileCopy('.')).byEntity);
const projected={...src,events:src.events.map(({details:_details,...event})=>event)};
const signal=new AbortController().signal;

describe('v119 question tables',()=>{
  for(const lang of languages) it('preserves all prior answer fields, evidence and language bodies in '+lang,()=>{
    const original=answerPacket(projected,lang);
    const table=parentAnswers(src,lang,subjects);
    expect(readAnswerTable(JSON.parse(JSON.stringify(table)))).toEqual(unpackQuestions(original));
    expect(Buffer.byteLength(JSON.stringify(table))).toBeLessThan(1400000);
    const legacy={...src,revision:118};
    expect(parentAnswers(legacy,lang,subjects)).toEqual(answerPacket({...projected,revision:118},lang));
  },30000);

  it('rejects invalid string references, missing stamps, alien roles and mixed subject proofs',async()=>{
    const table=parentAnswers(src,'ja',subjects);
    if(!('strings' in table))throw Error('Expected a table');
    expect(()=>readAnswerTable({...table,strings:[]})).toThrow();
    expect(()=>readAnswerTable({...table,stampsByRow:table.stampsByRow.slice(1)})).toThrow();
    expect(()=>readAnswerTable({...table,stampsByRow:table.stampsByRow.map(()=>-1)})).toThrow();
    const prefix='editions/'+revision+'/';
    const common={schemaVersion:1,revision};
    const locale={languages:[...languages],format:'quadrilingual'};
    const files=new Map<string,string>();
    const write=(path:string,body:object)=>{
      const text=JSON.stringify({...common,...body})+'\n';
      files.set(path,text);
      return fingerprint(text);
    };
    const archive=fingerprint(JSON.stringify(src));
    const delta='changes/118-119.json';
    const meta={
      [prefix+'archive.json']:archive,
      [prefix+'subjects.json']:write(prefix+'subjects.json',{subjects}),
      [delta]:write(delta,{from:118,added:[],removed:[],modified:[],invalidated:[]}),
    };
    const counts=Object.fromEntries(groups.map(g=>[g,data[g].length]));
    const update=(input:object)=>{
      const body=write(prefix+'answers-ja.json',{lang:'ja',archive:archive.sha256,...input});
      const manifest=write(prefix+'manifest.json',{...locale,counts,updatedAt,files:{...meta,[prefix+'answers-ja.json']:body}});
      write('editions.json',{...locale,manifest,available:[revision]});
    };
    let bytes=0;
    const requests:string[]=[];
    vi.stubGlobal('fetch',async(url:string)=>{
      const path=url.split('/api/v1/')[1];requests.push(path);
      const text=files.get(path)!;bytes+=Buffer.byteLength(text);
      return new Response(text);
    });
    try {
      update(table);
      const packet=await readEdition(revision,signal,undefined,'ja');
      expect(bytes).toBeLessThanOrEqual(1500000);
      expect(requests).not.toContain(prefix+'subjects.json');
      expect(requests.filter(p=>p==='editions.json')).toHaveLength(2);
      expect(packet.subjects).toEqual(subjects);
      expect(buildEngine(packet).ask('PDKとは何ですか？','ja').status).toBe('qualified');
      update({...table,roles:[]});
      await expect(readEdition(revision,signal,undefined,'ja')).rejects.toThrow(/subject/);
      update({...table,roles:[...table.roles,['missing',['eda']]]});
      await expect(readEdition(revision,signal,undefined,'ja')).rejects.toThrow(/subject/);
      update(table);
      files.set(prefix+'answers-ja.json','{}');
      await expect(readEdition(revision,signal,undefined,'ja')).rejects.toThrow('Stale file');
    } finally {vi.unstubAllGlobals();}
  },30000);
});
