import {groups} from './record-keys';
import {unpackQuestions, type packQuestions} from './question-snapshot';
import type {Snapshot} from './knowledge/library';

// This is a JSON representation, independent of HTTP content encoding. Only
// localized browser answers use it. Keep old editions and full exports intact.
export const firstTableEdition = 119;
const invalid=():never=>{throw Error('Invalid answer table')};

type Packet=ReturnType<typeof packQuestions>;
type Cell=string|number;
function recordIds(snapshot:Snapshot) {
  return groups.flatMap(group=>snapshot[group].map(row=>row.id));
}

export function answerTable(packet:Packet, snapshot:Snapshot) {
  const frequency=new Map<string,number>();
  function count(value:unknown) {
    if (Array.isArray(value)) {
      for (let i=1;i<value.length;i++) count(value[i]);
    } else if (typeof value==='string') {
      for (const s of value.split('\n')) frequency.set(s,(frequency.get(s)??0)+1);
    }
  }
  count(packet.rows);
  // Common strings get short decimal indices. Ties retain encounter order.
  const strings=[...frequency].filter(([s,n])=>n>1 && (s.length>=3 || !s))
    .sort((a,b)=>b[1]-a[1]).map(([s])=>s);
  const ids=new Map(strings.map((s,i)=>[s,i]));
  const symbol=(s:string)=>ids.get(s)??s;
  function encode(value:unknown):unknown {
    if (Array.isArray(value)) return [value[0],...value.slice(1).map(encode)];
    if (typeof value==='number') return {n:value};
    if (typeof value!=='string') return value;
    return value.includes('\n') ? [-1,...value.split('\n').map(symbol)] : symbol(value);
  }
  const versions=new Map(packet.batches.map(([id,i])=>[id,i]));
  const stampsByRow=recordIds(snapshot).map(id=>versions.get(id)??invalid());
  if (versions.size!==stampsByRow.length) invalid();
  return {table:1, strings, shapes:packet.shapes, rows:encode(packet.rows),
    stamps:packet.stamps, stampsByRow};
}

export function readAnswerTable(raw:unknown):Snapshot {
  const p=raw as ReturnType<typeof answerTable>;
  if(p?.table!==1 || !Array.isArray(p.strings) || !Array.isArray(p.stampsByRow) ||
     !p.strings.every(s=>typeof s==='string') || !Array.isArray(p.stamps)) invalid();
  const resolve=(cell:Cell):string=>{
    if(typeof cell==='string')return cell;
    if(!Number.isSafeInteger(cell) || cell<0 || cell>=p.strings.length) invalid();
    return p.strings[cell];
  };
  function decode(value:unknown):unknown {
    if(Array.isArray(value)) {
      if(value[0]===-1)return value.slice(1).map(resolve).join('\n');
      return [value[0],...value.slice(1).map(decode)];
    }
    if(value && typeof value==='object') {
      if(!('n' in value) || Object.keys(value).length!==1 || typeof value.n!=='number' || !Number.isFinite(value.n))
        return invalid();
      return value.n;
    }
    return typeof value==='number'?resolve(value):value;
  }
  const snapshot=unpackQuestions({shapes:p.shapes,rows:decode(p.rows),stamps:[],batches:[]});
  const ids=recordIds(snapshot);
  if(ids.length!==p.stampsByRow.length || new Set(ids).size!==ids.length ||
    !Array.isArray(snapshot.wiki) || snapshot.wiki.length!==snapshot.entities.length) invalid();
  const bodies=snapshot.wiki as unknown as Snapshot['wiki'][string][];
  snapshot.wiki=Object.fromEntries(snapshot.entities.map((e,i)=>[e.id,bodies[i]]));
  snapshot.versions=Object.fromEntries(ids.map((id,i)=>{
    const n=p.stampsByRow[i];
    if(typeof n!=='number' || !Number.isSafeInteger(n) || n<0 || n>=p.stamps.length) return invalid();
    const stamp=p.stamps[n];
    if(!stamp || !Number.isSafeInteger(stamp.revision) || stamp.revision<1 || stamp.revision>snapshot.revision ||
        typeof stamp.updatedAt!=='string' || !Number.isFinite(Date.parse(stamp.updatedAt))) return invalid();
    return [id,stamp];
  }));
  return snapshot;
}
