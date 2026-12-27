import { expect, it } from 'vitest';
import { loadArchive } from '../tools/archive';
import shapes from '../site/src/lib/atlas-geometry';
import { groupEvents, locate, intensity } from '../site/src/lib/atlas';

const data = loadArchive();
const items = locate(data);
const points = items.map(i => i.point);
const all = { role:'', topic:'', year:'', region:'' };

it('locates only cited events, preserving the role and start year', () => {
  const places = new Map(data.geography.map(g => [g.id,g]));
  const expected = data.events.filter(e => e.location && places.get(e.location)?.region);
  expect(points.map(p=>p.id).sort()).toEqual(expected.map(e=>e.id).sort());
  for (const {event,place,point} of items) {
    expect(place.sources.length).toBeGreaterThan(0);
    expect(point.year).toBe(event.on.slice(0,4));
    expect(point.role).toBe(place.role);
    const shape = shapes[point.region as keyof typeof shapes];
    expect(shape.path).toMatch(/^M[0-9., MZ]+Z$/);
    expect(shape.point.every(Number.isFinite)).toBe(true);
  }
  expect(locate({...data,geography:[]})).toEqual([]);
  expect(locate({...data,events:[]})).toEqual([]);
});

it('counts distinct events across shared place IDs, topics and repeated hits', () => {
  const world = groupEvents([...points,...points],all);
  expect(world.total).toBe(points.length);
  expect([...world.counts.values()].reduce((a,b)=>a+b,0)).toBe(world.total);
  const us = groupEvents(points,{...all,region:'us'});
  expect(us.counts).toEqual(world.counts);
  expect(us.visible.size).toBe(world.counts.get('us'));
  expect(us.visible.has('supercon-workshop')).toBe(true);
  const institutions = groupEvents(points,{...all,role:'institution',region:'us'});
  expect(institutions.visible.has('supercon-workshop')).toBe(false);
  expect(institutions.visible.has('riscv-start')).toBe(true);
  expect([0,1,2,3,4,100].map(intensity)).toEqual([0,1,2,2,3,3]);
});

it('does not manufacture a location or infer an industry score', () => {
  expect(groupEvents(points,{...all,year:'1983',role:'institution',region:'us'}).visible)
    .toEqual(new Set(['magic-start']));
  const noHits = groupEvents(points,{...all,year:'1994'});
  expect(noHits.total).toBe(0);
  expect(noHits.counts.size).toBe(0);
  expect(groupEvents(points,{...all,role:'foundry'}).visible.has('uoft-two-designs')).toBe(false);
  expect(groupEvents(points,{...all,role:'venue',region:'pt',year:'2026'}).visible)
    .toEqual(new Set(['porto-workshop','lisbon-workshop']));
});
