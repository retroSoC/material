import {expect, test} from 'vitest';
import {languages} from '../schemas/archive';
import {loadArchive} from '../tools/archive';
import {designTrails} from '../site/src/lib/design-trails';
import {listParams} from '../site/src/lib/browse';

const data=loadArchive();

test('localized design guides distinguish calls, publication dates and tested samples',()=>{
  for(const lang of languages){
    const trails=designTrails(data,lang);
    expect(trails.map(t=>t.id)).toEqual(['tt-designs','ecos-designs']);
    const [tt,ecos]=trails;
    expect(tt.stops.map(c=>c.event.on)).toEqual(['2022-09-01','2025-11','2026-04-30']);
    expect(tt.stops[0].source.published).toBe('2022-09-04');
    expect(tt.stops[0].run?.id).toBe('tt01');
    expect(tt.stops.flatMap(c=>c.designs).map(d=>[d.run.id,d.link.entry,d.link.stage])).toEqual([
      ['ttgf0p2','039','listed'],['ttgf0p2','033','tested'],
    ]);
    expect(ecos.stops[0].source.published).toBeUndefined();
    expect(ecos.stops[0].event.on).toBe('2025-10');
    expect(ecos.stops.flatMap(c=>c.designs).map(d=>[d.run.id,d.link.entry,d.link.role])).toEqual([
      ['ecos-55-first','SoC1','design'],['ecos-55-first','SoC2','design'],['ecos-55-first','Ana1','component'],
    ]);
    for(const trail of trails){
      expect(listParams(new URLSearchParams({trail:trail.id})).get('trail')).toBe(trail.id);
      expect(trail.title).toBeTruthy();
      expect(trail.lead).toBeTruthy();
      expect(trail.stops.every(stop=>stop.question && stop.source.name[lang])).toBe(true);
      expect(trail.stops.some(stop=>stop.report)).toBe(true);
      expect(trail.stops.flatMap(stop=>stop.designs).every(d=>d.link.note[lang])).toBe(true);
    }
  }
});

test('a missing or invalid dependency suppresses just the affected design guide',()=>{
  const ids=(input:typeof data)=>designTrails(input,'ja').map(t=>t.id);
  expect(ids({...data,news:data.news.filter(n=>n.id!=='tt-wafer-vga-news')})).toEqual(['ecos-designs']);
  expect(ids({...data,events:data.events.filter(e=>e.id!=='ics55-release')})).toEqual(['tt-designs']);
  expect(ids({...data,entities:data.entities.filter(e=>e.id!=='ecos-factory-ip')})).toEqual(['tt-designs']);
  expect(ids({...data,tapeouts:data.tapeouts.filter(t=>t.id!=='ttgf0p2')})).toEqual(['ecos-designs']);
  expect(ids({...data,sources:data.sources.filter(s=>s.id!=='ecos-results')})).toEqual(['tt-designs']);
  const changed=structuredClone(data);
  changed.sources.find(s=>s.id==='tinyqv-039-pin')!.verification='pending';
  expect(ids(changed)).toEqual(['ecos-designs']);
  changed.events.find(e=>e.id==='ecos-first-results')!.designLinks!.find(l=>l.id==='ysyx-8-c2')!.run='tt03';
  expect(ids(changed)).toEqual([]);
});
