import {readWindow,classify} from './news-window';
import {matchesProject,retainProjectFilters,type ProjectFacts} from './project-facts';
import { normalizeJapanese } from './japanese-query';
import { foldChinese } from './chinese-query';
import { roleMatch, roleParams } from './functions';
import { scopes } from './subjects';
import { matchesEvent, type Facet } from './event-filter';
export type { Facet } from './event-filter';

export const sections = ['news', 'timeline', 'wiki'] as const;
export type Section = (typeof sections)[number];
export const filters = ['year', 'project', 'entity', 'scope', 'topic', 'region', 'geo', 'placeRole', 'milestone', 'type', 'layer','access','purpose','q', 'order', 'view', 'role', 'yearBasis', 'period', 'until', 'trail'] as const;
export type Filter = (typeof filters)[number];

export interface FilterRow {
  text: string;
  kind: string;
  facets: Facet[];
  roles?: string[];
  evidence?: ProjectFacts;
}

export const fold = (value: string) =>
  foldChinese(normalizeJapanese(value))
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‐‑–—-]/g, '')
    .trim();

export function matches(row: FilterRow, params: URLSearchParams) {
  const choice = (key: Filter) => params.get(key) || '';
  if (choice('type') && row.kind !== choice('type')) return false;
  if (!roleMatch(row.roles??[],choice('role'))) return false;
  if(!matchesProject(row.evidence,params))return false;
  // Most catalog interactions only change facets. Avoid normalizing every
  // localized body when the reader has not supplied any text.
  const query = choice('q');
  if (query) {
    const text = fold(row.text);
    if (!fold(query).split(/\s+/).every(word=>text.includes(word))) return false;
  }
  const criteria = {
    entity:choice('entity'), scope:choice('scope'), year:choice('year'), project:choice('project'), topic:choice('topic'),
    region:choice('region'),geo:choice('geo'),placeRole:choice('placeRole'), milestone:choice('milestone')==='1',
  };
  const range=readWindow(params);
  if(range===false)return false;
  return row.facets.some(f => {
    const basis=f.publishedYear!==undefined && choice('yearBasis')!=='event'?'published':'event';
    return (!range || classify(basis==='published'?f.published:f.on,range)==='in') &&
      matchesEvent(f,basis,criteria);
  });
}

export function listParams(raw: URLSearchParams) {
  const clean = new URLSearchParams();
  for (const name of filters) {
    const value = raw.get(name);
    if ((['geo','placeRole','region'].includes(name) || (raw.has('geo') && ['year','topic'].includes(name) && !!value)) && raw.has(name) &&
        (raw.getAll(name).length!==1 || !value || !/^[a-z0-9-]{1,40}$/.test(value))) {
      clean.set(name,'invalid');
      continue;
    }
    if(name==='period' || name==='until'){
      if(name==='period'){
        const range=readWindow(raw);
        if(range===false)clean.set('period','invalid');
        else if(range){clean.set('period',range.period);clean.set('until',range.until)}
      }
      continue;
    }
    if (name==='trail') {
      if (value && ['origins','community','china','tt-designs','ecos-designs'].includes(value)) clean.set(name,value);
      continue;
    }
    if (name==='yearBasis') {
      // The publication default stays implicit in existing shared URLs.
      if (value==='event') clean.set(name, value);
      continue;
    }
    if (name==='role') {
      if (raw.has(name)) clean.set(name,roleParams(raw));
      continue;
    }
    if (value && (name === 'q' || /^[a-z0-9-]+$/.test(value))) clean.set(name, value.slice(0, 120));
  }
  retainProjectFilters(raw,clean);
  if (['project','entity','scope'].some(k=>raw.getAll(k).length>1 ||
      (raw.has(k) && raw.get(k)!=='' && raw.get(k)!==clean.get(k))) ||
      (raw.has('entity') && !raw.get('entity')) ||
      (raw.has('project') && !raw.get('project') && !!raw.get('entity')) ||
      (clean.has('scope') && (!scopes.some(s=>s===clean.get('scope')) || !clean.has('entity'))) ||
      (clean.has('entity') && clean.has('project') && clean.get('entity')!==clean.get('project'))) {
    clean.delete('scope');
    clean.delete('project');
    clean.set('entity','!invalid');
  }
  return clean;
}

export function windowState(opens: string, deadline: string, today: string) {
  if (today < opens) return 'upcoming';
  if (today > deadline) return 'closed';
  return today === deadline ? 'deadline' : 'open';
}
