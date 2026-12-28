import {projectFacts,matchesProject} from './project-facts';
import type { Archive } from '../../../schemas/archive';
import { roleMatch } from './functions';
import { fold } from './browse';

// Topics describe documented activity. Co-participation is an undirected
// link with the original event as evidence, never an inferred dependency.
export function landscape(data: Archive, functions:ReadonlyMap<string,readonly string[]>=new Map()) {
  const projects = data.entities.filter(p => p.kind === 'project');
  const byId = new Map(projects.map(p => [p.id,p]));
  return projects.map(project => {
    const events = data.events.filter(e => e.entity === project.id || e.related?.includes(project.id));
    const topics = [...new Set(events.flatMap(e => e.topics ?? []))];
    const peers = new Map<string, Archive['events']>();
    for (const event of events) {
      for (const id of new Set([event.entity, ...(event.related ?? [])])) {
        if (id === project.id || !byId.has(id)) continue;
        const shared = peers.get(id) ?? [];
        shared.push(event);
        peers.set(id, shared);
      }
    }
    const relations = [...peers].map(([id, shared]) => ({ peer: byId.get(id)!, shared }));
    const layers = project.disclosure?.layers ?? [];
    const meta = {
      evidence:projectFacts(project),
      roles: functions.get(project.id)??[],
      topics: topics.length ? topics : ['unclassified'],
      layers: layers.map(l => l.layer),
      // Only the event subject can claim the cited PDK. Peers share no implied process.
      pdks: [...new Set(events.filter(e=>e.entity===project.id).flatMap(e=>
        (e.technologyLinks??[]).filter(edge=>edge.relation==='uses-pdk').map(edge=>edge.target)))],
      stage: project.disclosure?.silicon?.stage ?? 'unknown',
      related: peers.size > 0,
      text: fold([project.id, ...Object.values(project.name), ...project.aliases,
        ...Object.values(project.intro)].join(' ')),
    };
    return { project, events, topics, relations, meta };
  }).sort((a,b) => a.project.id.localeCompare(b.project.id));
}

export type LandscapeMeta = ReturnType<typeof landscape>[number]['meta'];

export function inLandscape(meta: LandscapeMeta, params: URLSearchParams) {
  const topic = params.get('topic');
  if(!matchesProject(meta.evidence,params))return false;
  const stage = params.get('stage');
  return roleMatch(meta.roles??[],params.get('role')??'') && (!topic || meta.topics.includes(topic)) &&
    (!params.get('pdk') || meta.pdks.includes(params.get('pdk')!)) &&
    (!stage || stage === meta.stage) &&
    (params.get('linked') !== '1' || meta.related) &&
    fold(params.get('q') ?? '').split(/\s+/).every(word => meta.text.includes(word));
}
