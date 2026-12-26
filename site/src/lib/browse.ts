export const sections = ['news', 'timeline', 'wiki'] as const;
export type Section = (typeof sections)[number];
export const filters = ['year', 'project', 'topic', 'region', 'milestone', 'type', 'q', 'order', 'view', 'role'] as const;
export type Filter = (typeof filters)[number];

export interface Facet {
  year: string;
  projects: string[];
  topics: string[];
  region: string;
  milestone: boolean;
}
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
  // All active facets must match the same underlying event.
  return row.facets.some(
    (f) =>
      (!choice('year') || f.year === choice('year')) &&
      (!choice('project') || f.projects.includes(choice('project'))) &&
      (!choice('topic') || f.topics.includes(choice('topic'))) &&
      (!choice('region') || f.region === choice('region')) &&
      (choice('milestone') !== '1' || f.milestone),
  );
}

export function listParams(raw: URLSearchParams) {
  const clean = new URLSearchParams();
  for (const name of filters) {
    const value = raw.get(name);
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
