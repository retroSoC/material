import { expect, test } from 'vitest';
import { history, replay } from '../tools/editorial/history';
import { statistics } from '../site/src/lib/statistics';

test('the evidence supplement only locates documented events and scopes layer claims to pinned code', { timeout: 60_000 }, () => {
  const log = history('.');
  const previous = replay(log.slice(0,60));
  const next = replay(log.slice(0,61));
  const placed = next.data.events.filter(event =>
    event.location && !previous.data.events.find(old => old.id === event.id)?.location);
  expect(placed).toHaveLength(20);
  const roles = placed.map(event => {
    const place = next.data.geography.find(g => g.id === event.location)!;
    expect(place.sources.some(id=>event.sources.includes(id))).toBe(true);
    expect(place.sources.every(id=>next.data.sources.some(s=>s.id===id && s.grade==='S'))).toBe(true);
    return place.role;
  });
  expect(roles.filter(role=>role==='venue')).toHaveLength(15);
  expect(roles.filter(role=>role==='institution')).toHaveLength(5);
  const claims = next.data.entities.filter(p => p.kind==='project' && p.disclosure &&
    !previous.data.entities.find(old=>old.id===p.id)?.disclosure);
  expect(claims).toHaveLength(10);
  for (const project of claims) {
    expect(project.disclosure!.silicon).toBeUndefined();
    for (const claim of project.disclosure!.layers) {
      const src = next.data.sources.find(s => s.id===claim.source)!;
      const sha = new URL(src.url).pathname.split('/')[4];
      expect(sha).toMatch(/^[0-9a-f]{40}$/);
      expect(project.disclosure!.version).toContain(sha.slice(0,10));
    }
  }
  expect(statistics(next.data).coverage).toMatchObject({location:26,disclosure:48,silicon:16});
  expect(next.data.tapeouts).toEqual(previous.data.tapeouts);
  expect(next.data.metrics).toEqual(previous.data.metrics);
  expect(next.data.news).toEqual(previous.data.news);
  expect(next.wiki).toEqual(previous.wiki);
});
