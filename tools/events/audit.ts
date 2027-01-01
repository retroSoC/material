import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { languages, type Archive } from '../../schemas/archive';
import { digest, groups } from '../editorial/batch';
import { programs, sessions, type Program } from './program';

export function readPrograms() {
  return programs.parse(parse(readFileSync('data/fsic-programs.yaml','utf8')));
}

export function readSessions(editions: Program[]) {
  const groups = sessions.parse(parse(readFileSync('data/fsic-sessions.yaml','utf8')));
  const parents = new Map(editions.flatMap(p=>p.items).map(item=>[item.id,item]));
  const ids = new Set(parents.keys());
  const seen = new Set<string>();
  return groups.map(group => {
    const parent = parents.get(group.parent);
    if (parent?.kind!=='workshop' || seen.has(group.parent)) throw Error('Invalid session parent '+group.parent);
    seen.add(group.parent);
    const items = group.items.map(item => {
      if (!item.id.startsWith(group.parent+'-') || ids.has(item.id)) throw Error('Invalid session ID '+item.id);
      ids.add(item.id);
      return {...item,on:parent.on};
    });
    return {...group,items};
  });
}

// Only join explicitly curated IDs. A matching title, URL or time is not proof.
export function auditPrograms(data: Pick<Archive,'events'>, editions: Program[], nested = readSessions(editions)) {
  const parents = new Set(editions.map(edition => 'fsic-' + edition.year));
  const remaining = new Set(data.events.flatMap(event =>
    event.details?.filter(d => parents.has(event.id) || d.id.startsWith('fsic-')).map(d => d.id) ?? []));
  const reports = editions.map(edition => {
    const event = data.events.find(e => e.id === 'fsic-' + edition.year);
    const details = new Map(event?.details?.map(entry => [entry.id,entry]));
    const todo: string[] = [], matched: string[] = [], logistics: string[] = [];
    const children = nested.filter(g=>edition.items.some(i=>i.id===g.parent)).flatMap(g=>g.items);
    const all = [...edition.items,...children];
    for (const item of all) {
      if (item.kind === 'logistics') { logistics.push(item.id); continue; }
      const detail = details.get(item.id);
      if (!detail) { todo.push(item.id); continue; }
      const start = item.time?.split('-')[0].padStart(5,'0');
      if (detail.on !== item.on || detail.start !== start || detail.originalTitle !== item.title ||
          detail.kind !== item.kind || detail.section !== item.section ||
          (item.absent && detail.status === 'confirmed'))
        throw Error('Reconcile changed agenda entry ' + item.id);
      remaining.delete(item.id);
      matched.push(item.id);
    }
    return {year:edition.year, revision:edition.revision, status:edition.status,
      parent:event?.id ?? null, listed:edition.items.length, nested:children.length, matched, todo, logistics};
  });
  if (remaining.size) throw Error('Unmatched FSiC details: ' + [...remaining].join(', '));
  return reports;
}

// Local measurements from the approved bundle, never from the editorial preview.
// Two edition marker reads bracket the first localized answer (read-edition.ts).
export function baseline(root: string) {
  const file = (name:string) => join(root,name);
  const json = (name:string) => JSON.parse(readFileSync(file(name),'utf8'));
  const {revision, pages} = json('manifest.json');
  const api = 'api/v1/', dir = 'editions/' + revision + '/';
  const marker = api+'editions.json', manifest = api+dir+'manifest.json';
  if (json(marker).revision!==revision || json(manifest).revision!==revision)
    throw Error('Mixed local edition');
  const {files} = json(manifest);
  const snapshot = json(api+dir+'archive.json');
  if (snapshot.revision!==revision) throw Error('Mixed local archive');
  const records = Object.fromEntries(groups.map(key => [key, snapshot[key].map((r:{id:string})=>r.id)]));
  const searches = languages.map(lang => {
    const name = lang+'/search.json';
    const list: {url:string; terms:string}[] = json(name);
    const paths = [dir+'answers-'+lang+'.json', 'changes/'+(revision-1)+'-'+revision+'.json',
      ...['kits','subjects'].map(s=>dir+s+'.json').filter(s=>Object.hasOwn(files,s))];
    const bytes = (path:string) => statSync(file(path)).size;
    const estimate = 2*bytes(marker)+bytes(manifest)+paths.reduce((sum,path)=>{
      if (bytes(api+path)!==files[path].bytes) throw Error('Size mismatch: ' + path);
      return sum+files[path].bytes;
    },0);
    return {lang, entries:list.length, searchBytes:bytes(name), firstAnswerBytes:estimate,
      results:Object.fromEntries(['fsic','greyhound','librelane'].map(q=>
        [q,list.filter(r=>r.terms.includes(q)).map(r=>r.url)]))};
  });
  return {revision,records,pages,searches,identity:digest({records,pages,searches})};
}
