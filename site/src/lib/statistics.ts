import {placeIndex,documentedPlaces} from './places';
import type { Archive } from '../../../schemas/archive';
import { layers, topics } from '../../../schemas/archive';
import { tapeoutIndex, tapeoutSummary } from '../../../tools/tapeouts';

export function statistics(data: Archive) {
  const published = new Map(data.sources.map(s => [s.id, s.published]));
  const years = new Map<string, {events:number; news:number}>();
  function count(date: string | undefined, kind: 'events' | 'news') {
    const year = date?.slice(0,4) ?? 'undated';
    const row = years.get(year) ?? { events:0, news:0 };
    row[kind]++;
    years.set(year, row);
  }
  // A news item can cite several events and an event can span years.
  data.events.forEach(e => count(e.on, 'events'));
  data.news.forEach(n => count(published.get(n.source), 'news'));
  const projects = data.entities.filter(e => e.kind === 'project');
  const rows = tapeoutIndex(data);
  const runs = tapeoutSummary(rows);
  const measured = rows.filter(r => r.metric).sort((a,b) => b.metric!.value - a.metric!.value);
  return {
    annual: [...years].sort(([a],[b]) => a==='undated' ? 1 : b==='undated' ? -1 : b.localeCompare(a)).map(([year,values])=>({year,...values})),
    byTopic: topics.map(key => ({ key, count:data.events.filter(e=>e.topics?.includes(key)).length })),
    byGrade: (['S','A','B','C'] as const).map(key => ({key, sources:data.sources.filter(s=>s.grade===key)})),
    projects, runs, measured,
    byLayer: layers.map(key => {
      const claims = projects.flatMap(p => p.disclosure?.layers.filter(l => l.layer === key) ?? []);
      const na=projects.filter(p=>p.projectReview?.notApplicable?.includes(key)).length;
      return {key, na, unknown:projects.length-claims.length-na, documented:claims.length, open:claims.filter(l => l.access === 'open').length};
    }),
    coverage: {
      location: locatedEvents(data).length,
      disclosure: projects.filter(p=>p.disclosure).length,
      withLayers:projects.filter(p=>p.disclosure?.layers.length).length,
      withOpen:projects.filter(p=>p.disclosure?.layers.some(l=>l.access==='open')).length,
      validated:projects.filter(p=>p.disclosure?.silicon?.stage==='validated').length,
      silicon: projects.filter(p=>p.disclosure?.silicon).length,
      dated: data.news.filter(n=>published.get(n.source)).length,
    },
  };
}

export function locatedEvents(data: Archive) {
  const places=placeIndex(data);
  return data.events.filter(e=>documentedPlaces(e,places).length>0);
}
