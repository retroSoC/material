import { matchesEvent, type Facet } from './event-filter';
export type { Facet } from './event-filter';

export const sections = ['news', 'timeline', 'wiki'] as const;
export type Section = (typeof sections)[number];
export const filters = ['year', 'project', 'topic', 'region', 'milestone', 'type', 'q', 'order', 'view', 'role', 'yearBasis', 'trail'] as const;
export type Filter = (typeof filters)[number];

export interface FilterRow {
  text: string;
  kind: string;
  facets: Facet[];
  roles?: string[];
}

export const fold = (value: string) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‐‑–—-]/g, '')
    .trim();

export function matches(row: FilterRow, params: URLSearchParams) {
  const choice = (key: Filter) => params.get(key) || '';
  if (choice('type') && row.kind !== choice('type')) return false;
  if (choice('role') && !choice('role').split(',').every(role=>row.roles?.includes(role))) return false;
  const text = fold(row.text);
  if (
    !fold(choice('q'))
      .split(/\s+/)
      .every((word) => text.includes(word))
  )
    return false;
  const criteria = {
    year:choice('year'), project:choice('project'), topic:choice('topic'),
    region:choice('region'), milestone:choice('milestone')==='1',
  };
  return row.facets.some(f => matchesEvent(f,
    f.publishedYear !== undefined && choice('yearBasis')!=='event' ? 'published' : 'event', criteria));
}

export function listParams(raw: URLSearchParams) {
  const clean = new URLSearchParams();
  for (const name of filters) {
    const value = raw.get(name);
    if (name==='trail') {
      if (value && ['origins','community','china'].includes(value)) clean.set(name,value);
      continue;
    }
    if (name==='yearBasis') {
      // The publication default stays implicit in existing shared URLs.
      if (value==='event') clean.set(name, value);
      continue;
    }
    if (name==='role') {
      if (value && /^[a-z]+(,[a-z]+)*$/.test(value) && value.length<=120) clean.set(name,value);
      continue;
    }
    if (value && (name === 'q' || /^[a-z0-9-]+$/.test(value))) clean.set(name, value.slice(0, 120));
  }
  return clean;
}

export function windowState(opens: string, deadline: string, today: string) {
  if (today < opens) return 'upcoming';
  if (today > deadline) return 'closed';
  return today === deadline ? 'deadline' : 'open';
}
