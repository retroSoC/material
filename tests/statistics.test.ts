import { expect, it } from 'vitest';
import { loadArchive } from '../tools/archive';
import { statistics } from '../site/src/lib/statistics';

const a = loadArchive();

it('counts each event, report, source and project at its own grain', () => {
  const s = statistics(a);
  expect(s.annual.reduce((sum,r)=>sum+r.events,0)).toBe(a.events.length);
  expect(s.annual.reduce((sum,r)=>sum+r.news,0)).toBe(a.news.length);
  expect(s.byGrade.flatMap(g=>g.sources).map(row=>row.id).sort()).toEqual(a.sources.map(row=>row.id).sort());
  for (const row of s.byLayer) {
    const evidence = s.projects.flatMap(p=>p.disclosure?.layers ?? []).filter(l=>l.layer===row.key);
    expect(row.documented).toBe(evidence.length);
    expect(row.open).toBe(evidence.filter(l=>l.access==='open').length);
  }
  expect(s.coverage.location).toBe(a.events.filter(e=>e.location || e.placeLinks?.some(l=>l.status==='documented')).length);
  expect(s.runs.submissions).toBe(a.metrics.reduce((n,m)=>n+m.value,0));
});

it('keeps source publication years separate from overlapping event topics and start years', () => {
  const data = structuredClone(a);
  data.events = [{ ...data.events[0], on:'2020', end:'2021', topics:['eda','pdk'] }];
  data.news = [{ ...data.news[0], events:[data.events[0].id], source:data.sources[0].id }];
  data.sources[0].published = '2022';
  const report = statistics(data);
  expect(report.annual).toEqual([{year:'2022',events:0,news:1},{year:'2020',events:1,news:0}]);
  expect(report.byTopic.filter(row=>row.count)).toHaveLength(2);
  delete data.sources[0].published;
  expect(statistics(data).annual.at(-1)).toEqual({year:'undated',events:0,news:1});
});

it('keeps absent data distinct from zero submissions', () => {
  const empty = statistics({ sources:[],entities:[],events:[],news:[],geography:[],metrics:[],tapeouts:[] });
  expect(empty.annual).toEqual([]);
  expect(empty.runs.submissions).toBeNull();
  expect(empty.byLayer.every(row=>row.documented===0)).toBe(true);
});
