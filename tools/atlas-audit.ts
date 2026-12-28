import assert from 'node:assert/strict';
import { parse } from 'parse5';
import { readFileSync } from 'node:fs';
import { history, replay } from './editorial/history';
import { loadArchive } from './archive';
import { locate } from '../site/src/lib/atlas';
import { placeIndex, eventRegions } from '../site/src/lib/places';
import shapes from '../site/src/lib/atlas-geometry';
import { eventIndexes } from './dataset/files';
import { digest } from './editorial/batch';

// Frozen inventory, independent of changes to the draft or later withdrawals.
const log=history('.');
const base = replay(log.slice(0, 91)).data;
assert.equal(base.events.length,507);
// Observed in both signed v91 HTML files. Keep this fixed even when pins change.
const previousButtons=new Set('au ca ch cn de dk es fi fr gb in it lv pa pk pl pt se si us'.split(' '));
const pilot = new Set(["singapore-museum","yanqihu-tapeout","basilisk-release","openroad-ucsd","oshcamp-talks","pico-workshop","munich-submission","efcl-bari-call","croc-release","agent-ppa","hanyang-tiny-thesis","tool-opinion"]);
const lines = (name:string) => readFileSync('data/library/'+name+'.jsonl','utf8')
  .trim().split(/\r?\n/).map(s=>JSON.parse(s));
const details = new Set(lines('detail').map(row=>row.id));
const origins = new Map<string,Set<string>>();
for (const entry of lines('entries')) {
  for (const id of entry.preview) {
    const ids = origins.get(id) ?? new Set<string>();
    for (const ref of entry.records) if (details.has(ref)) ids.add(ref);
    origins.set(id,ids);
  }
}
const sources = new Map(base.sources.map(s=>[s.id,s]));
const places = new Map(base.geography.map(p=>[p.id,p]));
const draft = loadArchive();
const active = new Map(draft.events.map(e=>[e.id,e]));
const currentPlaces = placeIndex(draft);
if (process.argv.includes('--public')) {
  const root='.cache/editorial/public/';
  const json=(file:string)=>JSON.parse(readFileSync(root+'api/v1/'+file,'utf8'));
  const published=json('archive.json');
  assert.equal(published.revision,log.at(-1)?.sequence);
  for (const [key,rows] of Object.entries(draft)) {
    const sort=(items:{id:string}[])=>[...items].sort((a,b)=>a.id.localeCompare(b.id));
    assert.equal(digest(sort(published[key])),digest(sort(rows)),key+' differs from approved edition');
  }
  const expected=eventIndexes(draft);
  const seen=new Set<string>();
  for (const [key,refs] of expected) {
    if (!key.startsWith('regions/')) continue;
    const actual=json(key);
    assert.equal(actual.revision,published.revision);
    assert.deepEqual([...actual.events].sort(),[...refs].sort(),key);
    if (key!=='regions/unknown.json') seen.add(key.slice(8,-5));
  }
  const points=locate(draft).map(i=>i.point);
  const links=(items:typeof points)=>items.map(p=>[p.id,p.region,p.role].join('/')).sort();
  for(const lang of ['zh','en']){
    const html=parse(readFileSync(root+lang+'/atlas/index.html','utf8'));
    const buttons:string[]=[], options:string[]=[], rows=new Set<string>();
    const rendered: typeof points=[];
    function visit(node: import('parse5').DefaultTreeAdapterMap['node']) {
      if('attrs' in node){
        const attrs=new Map(node.attrs.map(a=>[a.name,a.value]));
        if(node.tagName==='button' && attrs.has('data-region')) {
          const code=attrs.get('data-region')!;
          if(attrs.get('class')?.split(' ').includes('map-pin')) buttons.push(code);
          else options.push(code);
        }
        if(attrs.has('data-atlas-row')){
          const places: typeof points=JSON.parse(attrs.get('data-atlas-row')!);
          assert(places.length && places.every(p=>p.id===places[0].id));
          assert(!rows.has(places[0].id),'duplicate row');
          rows.add(places[0].id);
          rendered.push(...places);
        }
      }
      if('childNodes' in node)node.childNodes.forEach(visit);
    }
    visit(html);
    assert.deepEqual(buttons.sort(),[...seen].sort(),lang+' map buttons');
    assert.deepEqual(options.sort(),[...seen].sort(),lang+' country list');
    assert.deepEqual(links(rendered),links(points),lang+' map evidence');
    console.error(lang, 'v'+published.revision,rows.size,'events',buttons.length,'regions',rendered.length,'place links');
  }
}
const ids = new Set(base.events.map(e=>e.id));
const ordered = [...ids, ...[...active.keys()].filter(id=>!ids.has(id))].sort();
console.log('id\tstart\tv91_region\tv91_role\tv91_map\torder\tintake\tevidence\tdraft_regions\tdraft_status\tdraft_places\tplace_evidence');
for(const id of ordered) {
  const old = base.events.find(e=>e.id===id);
  const place = old?.location ? places.get(old.location) : undefined;
  const next = active.get(id);
  const task = !old ? 'new' : place?.region ? '76' : pilot.has(id) ? '79' :
    old.milestone || old.on.slice(0,4)<'2020' ? '80' : old.kind==='release' ? '82' : '81';
  const origin = origins.get(id)?.size ? 'detail' :
    old?.sources.some(s=>sources.get(s)?.lines?.length) ? 'lines' : 'external';
  const region = place?.region;
  const marker = !place ? 'no-place' : !region ? 'no-code' :
    !(region in shapes) ? 'no-outline' : previousButtons.has(region) ? 'shown' : 'no-button';
  const regions = next ? eventRegions(next,currentPlaces).filter(code=>code!=='unknown').sort() : [];
  const linked = [next?.location,...(next?.placeLinks??[]).map(l=>l.place)].filter((k): k is string=>!!k);
  const refs=linked.flatMap(k=>currentPlaces.get(k)?.sources??[]);
  if(next?.placeReview) refs.push(next.placeReview.source);
  console.log([id,(old??next)!.on,region??'-',place?.role??'-',old?marker:'-',task,
    origin,[...new Set([...(old?.sources??[]),...(place?.sources??[])])].join(','),
    regions.join(',')||'-',next ? next.placeReview?.status ?? (regions.length?'legacy':'pending') : 'withdrawn',
    linked.join(',')||'-',[...new Set(refs)].join(',')||'-'].join('\t'));
}
