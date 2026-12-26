import type { Archive, Milestone } from '../../../schemas/archive';
import { tapeoutIndex, tapeoutSummary } from '../../../tools/tapeouts';

type Link = NonNullable<Milestone['technologyLinks']>[number];
type Citation = Pick<Archive['sources'][number], 'id' | 'grade' | 'url' | 'name' | 'published'>;
type Edge = Pick<Link, 'target' | 'relation'> & { citations: Citation[] };
type Case = { event: Milestone; version: string; edges: Edge[] };

// The client can run the same intersection over compact case metadata.
export function reverseIndex<T extends { edges: {target: string}[] }>(cases: T[]) {
  const byTarget = new Map<string, Set<T>>();
  for (const item of cases) for (const edge of item.edges) {
    if (!byTarget.has(edge.target)) byTarget.set(edge.target, new Set());
    byTarget.get(edge.target)!.add(item);
  }
  function matching(ids: string[]) {
    const first = byTarget.get(ids[0]);
    if (!first) return [];
    return [...first].filter(item => ids.every(id => byTarget.get(id)?.has(item)));
  }
  return { byTarget, matching };
}

export function evidenceIndex(data: Archive, revision: number) {
  const sources = new Map(data.sources.map(s => [s.id,s]));
  const entities = new Set(data.entities.map(e => e.id));
  const cases: Case[] = [];
  // A validated event has exactly one subject. Never combine its versions,
  // or infer a technical edge from participants, dates or a process name.
  for (const event of data.events) {
    if (!event.technologyLinks || !entities.has(event.entity)) continue;
    const versions = new Map<string, Case>();
    for (const {target, relation, version, source} of event.technologyLinks) {
      const citation = sources.get(source);
      if (!citation || !entities.has(target) || !event.sources.includes(source)) continue;
      if (!versions.has(version)) versions.set(version, {event, version, edges: []});
      const {edges} = versions.get(version)!;
      let edge = edges.find(e => e.target === target && e.relation === relation);
      if (!edge) {
        edge = {target, relation, citations: []};
        edges.push(edge);
      }
      if (!edge.citations.some(c => c.id === source)) edge.citations.push(citation);
    }
    cases.push(...versions.values());
  }
  cases.sort((a,b) => b.edges.length - a.edges.length || a.event.id.localeCompare(b.event.id,'en')
    || a.version.localeCompare(b.version,'en'));
  const runs = new Map(tapeoutIndex(data).map(row => [row.run.id,row]));
  return { revision, cases, ...reverseIndex(cases), runs };
}

export function coverage(index: ReturnType<typeof evidenceIndex>) {
  const rows = [...index.runs.values()];
  const runs = rows.filter(r => r.run.status !== 'host');
  const edges = index.cases.flatMap(c => c.edges);
  const relations = { 'uses-tool':0, 'uses-pdk':0, 'implements-isa':0 };
  for (const edge of edges) relations[edge.relation]++;
  return {
    revision:index.revision, cases:index.cases.length, edges:edges.length, relations,
    targets:[...index.byTarget.keys()].sort(),
    tapeouts:tapeoutSummary(rows),
    missingProgress:runs.filter(r=>!r.run.progress).map(r=>r.run.id),
    missingProcessSource:runs.filter(r=>r.run.process && !r.run.processSource).map(r=>r.run.id),
  };
}
