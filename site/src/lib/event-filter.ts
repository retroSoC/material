import type { Milestone } from '../../../schemas/archive';

import { involves } from './subjects';
export const yearBases = ['published', 'event'] as const;
export type YearBasis = typeof yearBases[number];

export interface Facet {
  year: string;
  publishedYear?: string;
  projects: string[];
  topics: string[];
  // A report links to events by position. Keep one facet per occurrence,
  // including when several countries share the same event.
  region: string | string[];
  milestone: boolean;
}

export function eventFacet(event: Milestone, region: Facet["region"], publishedYear?: string): Facet {
  return {
    year: event.on.slice(0,4), publishedYear,
    projects: [event.entity,...(event.related ?? [])],
    topics: event.topics ?? [], region, milestone: !!event.milestone,
  };
}

export function yearOf(facet: Facet, basis: YearBasis) {
  return basis === 'published' ? facet.publishedYear ?? 'undated' : facet.year;
}

type Criteria = { entity?:string; scope?:string; year?: string; project?: string; topic?: string; region?: string; milestone?: boolean };

// The publication year belongs to the report. Every other filter must
// intersect on one occurrence, even when an article covers multiple years.
export function hasRegion(f: Facet, code: string) {
  return typeof f.region==='string' ? f.region===code : f.region.includes(code);
}

export function matchesEvent(f: Facet, basis: YearBasis, filter: Criteria) {
  if (filter.scope && !filter.entity) return false;
  // eventFacet places the primary subject first, followed by participants.
  if (filter.entity && (!involves(f.projects[0],f.projects,filter.entity,filter.scope||'all') ||
      (filter.project && filter.project!==filter.entity))) return false;
  return (!filter.year || yearOf(f,basis) === filter.year) &&
    (!filter.project || f.projects.includes(filter.project)) &&
    (!filter.topic || f.topics.includes(filter.topic)) &&
    (!filter.region || hasRegion(f,filter.region)) &&
    (!filter.milestone || f.milestone);
}
