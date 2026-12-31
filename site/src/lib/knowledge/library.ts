import { designRecords,selectDesigns,type DesignFilter } from '../design-records';
import {projectRows,findProjects,type ProjectFilter} from '../project-index';
import {geography, eventRegions,documentedPlaces} from '../places';
import type { SubjectRows } from '../subject-file';
import type { Scope } from '../subjects';
import { roleMatch } from '../functions';
import type { Kit } from '../kits';
import type { Archive, Language, Milestone } from '../../../../schemas/archive';
import { eventFacet, matchesEvent, type YearBasis } from '../event-filter';
import { queries, relations } from '../relations';
import { trace, type Published, type Delta } from '../trace';
import { groups, sourceIds, type Group } from '../record-keys';

type Row = Archive[Group][number];
export type Entry = { group: Group; row: Row };
export type Filters = {
  entity?:string; scope?:Scope; roles?:string[]; kind?:Archive['entities'][number]['kind'];
  project?:string; year?:string; yearBasis?:YearBasis; region?:string; placeRole?:string; geo?:string; source?:string;
  status?:Archive['tapeouts'][number]['status']; topic?:string; milestone?:boolean;
};
export type Snapshot = Published & { wiki: Record<string, Record<Language,string>> };

// Callers verify the current edition before handing this pure layer a snapshot.
export function knowledge(data:Snapshot, delta?:Delta, links=relations(data,data.revision), kits:Kit[]=[], subjects?:SubjectRows) {
  const revision=data.revision;
  if (links.revision!==revision || (revision===1 ? !!delta :
      !delta || delta.from!==revision-1 || delta.revision!==revision)) throw Error('Mismatched knowledge edition');
  const query=queries(links);
  const directory=subjects && new Map(subjects.map(s=>[s.id,s]));
  const entries = new Map<string, Entry>();
  for (const group of groups) for (const row of data[group]) entries.set(row.id, { group, row });
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = new Map(data.events.map((e) => [e.id, e]));
  const runs = new Map(data.tapeouts.map((t) => [t.id, t]));
  const places = new Map(data.geography.map((g) => [g.id, g]));

  function lookup(id: string, group?: Group) {
    const entry = entries.get(id);
    if (!entry || (group && group !== entry.group)) throw new Error('Record unavailable in this edition');
    return entry;
  }
  function evidence(id: string, lang: Language) {
    return sourceIds(lookup(id).row).map((ref) => {
      const s = sources.get(ref)!;
      return { id: ref, title: s.name[lang], author: s.author, url: s.url, grade: s.grade,
        published: s.published, consulted: s.consulted, lines: s.lines };
    });
  }
  function record(id: string, group?: Group) {
    const entry = lookup(id, group);
    return { group: entry.group, record: entry.row, batch: data.versions[id],
      wiki: entry.group === 'entities' ? data.wiki[id] : undefined };
  }
  function compare(from: number, to: number, limit: number, offset: number) {
    if (!delta || from !== delta.from || to !== revision)
      throw new Error('Only the current adjacent change set is available');
    const kinds = ['added', 'modified', 'removed', 'invalidated'] as const;
    const rows = kinds.flatMap((kind) => delta[kind].map((key) => {
      const [group, id, extra] = key.split('/');
      if (extra !== undefined || !groups.some(g=>g===group) || !id || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id) ||
          (kind === 'removed' ? entries.has(id) : entries.get(id)?.group !== group))
        throw new Error('Invalid change reference');
      return { kind, key };
    }));
    return { from, to, counts: Object.fromEntries(kinds.map((k) => [k, delta[k].length])),
      total: rows.length, items: rows.slice(offset, offset + limit) };
  }
  const geo = (e:Milestone)=>geography(e,places);
  const regions = (e: Milestone) => eventRegions(e,places);
  const locations = (e: Milestone) => documentedPlaces(e,places);
  function matches({ row }: Entry, f: Filters) {
    if (f.scope && !f.entity || f.entity && f.project && f.entity!==f.project) return false;
    if (f.entity && !('on' in row || 'events' in row)) return false;
    if (f.roles || f.kind) {
      if (!('aliases' in row) || f.kind && row.kind!==f.kind) return false;
      if (f.roles && (!directory || !roleMatch(directory.get(row.id)?.roles??[],f.roles.join(',')))) return false;
    }
    if (f.source && !sourceIds(row).includes(f.source)) return false;
    const extra = f.topic || f.milestone || f.entity || f.geo || f.placeRole;
    if (!extra && !f.year && !f.region && !f.project && !f.status) return true;
    if (!extra && !f.year && !f.region && !f.project && f.status) {
      if ('status' in row) return row.status === f.status;
      if ('measure' in row) return runs.get(row.shuttle)?.status === f.status;
    }
    if ('aliases' in row) {
      if(f.region||f.geo||f.placeRole) return data.events.some(e=>
        (e.entity===row.id || e.related?.includes(row.id)) &&
        matchesEvent(eventFacet(e,regions(e),undefined,geo(e)),'event',f) &&
        (!f.status || !!e.shuttle && runs.get(e.shuttle)?.status===f.status));
      return !extra && row.id === f.project && !f.year && !f.status;
    }
    const associated = 'on' in row ? [row] : 'events' in row ? row.events.map((id) => events.get(id)!) : [];
    const isNews = 'events' in row;
    const published = isNews ? sources.get(row.source)?.published?.slice(0,4) ?? 'undated' : undefined;
    return associated.some(e => matchesEvent(eventFacet(e,regions(e),published,geo(e)),
      isNews ? f.yearBasis ?? 'event' : 'event', f) &&
      (!f.status || (e.shuttle && runs.get(e.shuttle)?.status === f.status)));
  }
  function configurations(lang:Language,filter:{kit?:string;tool?:string}={}) {
    return kits.flatMap(k=>{
      if (filter.kit && filter.kit!==k.id) return [];
      const tools=k.tools.filter(t=>!filter.tool || filter.tool===t.id).map(t=>({
        id:t.id, detail:t.detail[lang], source:t.source,
      }));
      if (filter.tool && !tools.length) return [];
      const sources=new Set([...k.sources,...tools.map(t=>t.source)]);
      return [{id:k.id,process:k.process,variants:k.variants,scope:k.scope[lang],tools,
        evidence:[...sources].flatMap(id=>evidence(id,lang))}];
    });
  }
  const instances=revision>=109?designRecords(data):undefined;
  function designs(filter:DesignFilter={}){
    if(!instances)throw Error('No design index in this edition');
    return selectDesigns(instances,filter);
  }
  const projects=revision>=102?projectRows(data):undefined;
  function projectEvidence(filter:ProjectFilter) {
    if(!projects)throw Error('Project evidence index unavailable in this edition');
    return findProjects(projects,filter);
  }
  const trail = (ids:string[],lang:Language)=>trace(data,ids,lang,delta);
  return { revision, data, designs, projectEvidence, entries, events, runs, geo, regions, locations, record, evidence, compare, matches, trail, configurations, directory, ...query };
}
export type Library = ReturnType<typeof knowledge>;
