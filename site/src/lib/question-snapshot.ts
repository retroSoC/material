import type {Snapshot} from './knowledge/library';

// A lossless JSON representation for the first browser question. Object
// columns are named once per shape. Arrays start with a null discriminator.
// The public archive and its digest remain the canonical representation.
export function packQuestions({versions,...records}:Pick<Snapshot,'versions'> & Record<string,unknown>) {
  const shapes:string[][]=[];
  const keys=new Map<string,number>();
  function encode(value:unknown):unknown {
    if(Array.isArray(value))return [null,...value.map(encode)];
    if(value===null || typeof value!=='object')return value;
    const columns=Object.keys(value);
    const key=JSON.stringify(columns);
    if(!keys.has(key))keys.set(key,shapes.push(columns)-1);
    return [keys.get(key),...Object.values(value).map(encode)];
  }
  const stamps:string[]=[];
  const batches=Object.entries(versions).map(([id,stamp])=>{
    const key=JSON.stringify(stamp);
    const index=stamps.indexOf(key);
    return [id,index<0?stamps.push(key)-1:index];
  });
  const rows=encode(records);
  return {shapes,rows,batches,stamps:stamps.map(s=>JSON.parse(s))};
}

export function unpackQuestions(raw:unknown):Snapshot {
  const {shapes,rows,batches,stamps}=raw as ReturnType<typeof packQuestions>;
  const invalid=():never=>{throw Error('Invalid question snapshot')};
  if(!Array.isArray(shapes)||!Array.isArray(stamps)||!Array.isArray(batches))invalid();
  for(const keys of shapes){
    if(!Array.isArray(keys)||keys.some(k=>typeof k!=='string')||new Set(keys).size!==keys.length)invalid();
  }
  function decode(value:unknown):unknown {
    if(!Array.isArray(value))return value!==null && typeof value==='object'?invalid():value;
    const [index,...cells]=value;
    if(index===null)return cells.map(decode);
    if(!Number.isSafeInteger(index)||shapes[index]?.length!==cells.length)invalid();
    return Object.fromEntries(shapes[index].map((key,i)=>[key,decode(cells[i])]));
  }
  const versions=Object.fromEntries(batches.map(pair=>{
    if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string')invalid();
    const index=Number(pair[1]);
    if(!Number.isSafeInteger(index)||index!==pair[1]||!stamps[index])invalid();
    return [pair[0],stamps[index]];
  }));
  if(Object.keys(versions).length!==batches.length)invalid();
  return {...decode(rows) as Omit<Snapshot,'versions'>,versions};
}

// For an interactive answer keep cross-language entity aliases and event
// search text. Display-only fields travel in the requested language only.
// This projection is never returned by the archive reader or the MCP service.
export function answerPacket(data:Snapshot,lang:import('../../../schemas/archive').Language,orderedWiki=false){
  const single=(value:Record<string,string>)=>({[lang]:value[lang]});
  const projected={
    ...data,
    wiki:orderedWiki?data.entities.map(e=>single(data.wiki[e.id])):
      Object.fromEntries(Object.entries(data.wiki).map(([k,v])=>[k,single(v)])),
    sources:data.sources.map(s=>({...s,name:single(s.name)})),
    geography:data.geography.map(g=>({...g,name:single(g.name)})),
    news:data.news.map(n=>({...n,title:single(n.title),summary:single(n.summary)})),
    entities:data.entities.map(e=>({...e,intro:single(e.intro),...(e.projectReview?{projectReview:{
      ...e.projectReview,scope:single(e.projectReview.scope),locator:single(e.projectReview.locator),
    }}:{})})),
    events:data.events.map(e=>({...e,...(e.placeReview?{placeReview:{...e.placeReview,note:single(e.placeReview.note)}}:{})})),
  };
  return packQuestions(projected);
}
