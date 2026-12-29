import type { Archive, Language } from '../../../schemas/archive';
import { groups } from './record-keys';
import { evidenceIndex } from './evidence';

type Stamp = { revision: number; updatedAt: string };
export type Published = Archive & Stamp & {versions: Record<string,Stamp>};
export type Delta = {from:number; revision:number; added:string[]; modified:string[]; invalidated:string[]; removed:string[]};
type Row = {group:keyof Archive; id:string; label:string; notes:string[]; batch:Stamp; dates:string[]; versions:string[]; sources:string[]};


// Expand only evidence relevant to the selection. Never follow arbitrary URLs,
// use withdrawn bodies or treat a new batch stamp as a factual correction.
export function trace(data: Published, ids: string[], lang: Language, delta?: Delta) {
  const revision=data.revision;
  if (revision>1 && (delta?.revision!==revision || delta.from!==revision-1)) throw Error('Wrong change window');
  const rows=new Map<string,Row>();
  const refs=new Set<string>();
  const zh=lang !== 'en';
  const index=evidenceIndex(data,revision);
  function stamp(id:string) {
    const batch=data.versions[id];
    if (!batch || !Number.isSafeInteger(batch.revision) || batch.revision<1 || batch.revision>revision)
      throw Error('Invalid batch');
    return batch;
  }
  function add(id:string) {
    if (rows.has(id)) return;
    const group=groups.find(g=>data[g].some(r=>r.id===id));
    if (!group || delta?.removed.includes(group+'/'+id)) throw Error('Record unavailable');
    const item=data[group].find(r=>r.id===id)!;
    const sources='sources' in item ? item.sources : 'source' in item ? [item.source] : [id];
    const label='title' in item ? item.title[lang] : 'name' in item ?
      (typeof item.name==='string'?item.name:item.name[lang]) :
      (lang === 'zh-tw' ? '投稿專案 · ' : lang === 'zh' ? '投稿项目 · ' : 'Submitted projects · ')+item.value;
    const row:Row={id,group,label,batch:stamp(id),dates:[],versions:[],notes:[],sources};
    rows.set(id,row);
    for (const ref of sources) refs.add(ref);
    if ('on' in item) {
      row.dates.push(item.on+(item.end?' – '+item.end:''));
      row.versions=[...new Set((item.technologyLinks??[]).map(t=>t.version))];
      for (const link of item.technologyLinks??[]) {
        const target=data.entities.find(e=>e.id===link.target);
        if (!target) throw Error('Unavailable target');
        const verb=link.relation==='implements-isa'?(lang === 'zh-tw' ? '實作' : lang === 'zh' ? '实现' : 'Implements'):
          link.relation==='uses-pdk'?(lang === 'zh-tw' ? '使用製程套件' : lang === 'zh' ? '使用工艺套件' : 'Uses PDK'):(zh?'使用工具':'Uses tool');
        row.notes.push(verb+' '+target.name[lang]+' · '+link.version+' · '+link.source);
      }
      for (const link of item.placeLinks??[]) add(link.place);
      if (item.placeReview) row.notes.push(item.placeReview.note[lang]);
      if (item.location) add(item.location);
    } else if ('events' in item) {
      item.events.forEach(add);
    } else if ('aliases' in item) {
      if (item.disclosure) {
        const {repository,version,silicon}=item.disclosure;
        row.versions.push(version);
        if (repository) {
          const code=repository.name+' @ '+repository.revision;
          row.versions.push(code);
          row.notes.push((lang === 'zh-tw' ? '儲存庫快照 · ' : lang === 'zh' ? '仓库快照 · ' : 'Repository snapshot · ')+code+' · '+repository.source);
          if(silicon) row.notes.push((lang === 'zh-tw' ? '獨立的晶片製作進度紀錄 · ' : lang === 'zh' ? '独立的硅进度记录 · ' : 'Chip status tracked separately · ')+version+' · '+silicon.source);
        }
      }
      for (const c of index.cases) if (c.event.entity===id || c.edges.some(edge=>edge.target===id)) add(c.event.id);
    } else if ('status' in item) {
      const run=index.runs.get(id)!;
      if (item.process) row.versions.push(item.process);
      if (item.call) row.dates.push(item.call.opens+' – '+item.call.deadline);
      for (const step of item.progress??[]) row.dates.push((zh?'截至 ':'By ')+step.asOf+' · '+step.note[lang]+' · '+step.source);
      if (run.metric) add(run.metric.id);
      for (const e of run.events) add(e.id);
    }
  }
  ids.forEach(add);
  const sources=[...refs].map(id=>{
    const s=data.sources.find(item=>item.id===id);
    if (!s || s.verification!=='checked' || !s.url.startsWith('https://') || delta?.removed.includes('sources/'+id))
      throw Error('Missing evidence');
    return {id,batch:stamp(id),name:s.name[lang],url:s.url,author:s.author,grade:s.grade,
      published:s.published,consulted:s.consulted,lines:s.lines};
  });
  const keys=new Set([...Array.from(rows.values(),r=>r.group+'/'+r.id),...sources.map(s=>'sources/'+s.id)]);
  const direct=delta ? [...new Set(delta.modified.filter(k=>keys.has(k)))] : [];
  const added=delta ? [...new Set(delta.added.filter(k=>keys.has(k)))] : [];
  // If the corrected source itself is in this trail, don't announce the
  // same correction again for each dependent report or event.
  const indirect=delta && !direct.length && [...keys].some(k=>delta.invalidated.includes(k));
  return {revision,from:delta?.from,rows:[...rows.values()],sources,direct,added,indirect};
}
export type Trail = ReturnType<typeof trace>;
