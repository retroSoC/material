import {projectFacts} from './project-facts';
import {documentedPlaces, geography, eventRegions, placeIndex} from './places';
import { eventFacet } from './event-filter';
import { archive, profiles, events, forEntity, participants, project, relatedEvents, reports, source } from './catalog';
import { entityKinds, formatDate, href, eventLabel, nav, topicNames, localizedAliases } from './i18n';
import type { Language, Milestone, Project, Report } from '../../../schemas/archive';
import type { Facet, FilterRow, Section } from './browse';

export function hasPendingEvidence(item: Milestone | Project | Report, resolve = source) {
  const ids = 'source' in item ? [item.source] : item.sources;
  return ids.some((id) => resolve(id).verification === 'pending');
}

const places = placeIndex(archive);

export function eventPlaces(event: Milestone) {
  return documentedPlaces(event,places);
}

function facet(event: Milestone): Facet {
  const regions=eventRegions(event,places);
  return eventFacet(event,regions.length===1?regions[0]:regions,undefined,geography(event,places));
}

export function metadata(item: Milestone | Report | Project, occurrence?: Milestone): FilterRow {
  const related = occurrence ? [occurrence] : 'events' in item ? relatedEvents(item) : 'on' in item ? [item] : forEntity(item.id);
  const facets = related.map(facet);
  const labels =
    'name' in item
      ? [...Object.values(item.name), ...Object.values(item.intro), ...localizedAliases(item.aliases)]
      : [...Object.values(item.title), ...Object.values(item.summary)];
  if ('events' in item) {
    const ref = source(item.source);
    if (occurrence) labels.push(...Object.values(occurrence.title));
    labels.push(ref.author, ...Object.values(ref.name));
    facets.forEach((f,i)=>{
      f.publishedYear=ref.published?.slice(0,4)??'undated';
      f.published=ref.published;
      f.on=related[i].on;
    });
  }
  if (!('name' in item)) {
    for (const id of new Set(related.flatMap(participants))) {
      const entity = project(id);
      labels.push(...Object.values(entity.name), ...localizedAliases(entity.aliases));
    }
  }
  for (const event of related) {
    for (const topic of event.topics ?? []) labels.push(...Object.values(topicNames[topic]));
    if (event.shuttle) labels.push(event.shuttle);
  }
  if (!facets.length)
    // A directory-only entity has no event, not even an unlocated one.
    facets.push({ year: 'undated', region: '', topics: [], projects: [], milestone: false });
  return { evidence:'kind' in item && item.kind==='project'?projectFacts(item):undefined,
    roles: 'name' in item ? profiles.byEntity.get(item.id) : undefined, text: labels.join(' '), kind: 'name' in item ? item.kind : '', facets };
}

export function listing(section: Section, lang: Language) {
  const entries = section === 'news' ? reports : section === 'timeline' ? events : archive.entities;
  return entries.map((item) => {
    const meta = metadata(item);
    const date = 'on' in item ? item.on : 'source' in item ? source(item.source).published : undefined;
    const path = section === 'timeline' ? 'events' : section;
    const label =
      'name' in item
        ? entityKinds[item.kind][lang]
        : 'on' in item
          ? eventLabel(item,lang)
          : formatDate(date, lang);
    return {
      id: item.id,
      url: href(lang, path + '/' + item.id),
      title: 'name' in item ? item.name[lang] : item.title[lang],
      description: 'intro' in item ? item.intro[lang] : item.summary[lang],
      date,
      section: nav[section][lang],
      label,
      meta,
      item,
    };
  });
}
