import type { Archive } from '../../../schemas/archive';

export type Place = Archive['geography'][number];
export type MapPoint = { id: string; region: string; role: Place['role']; year: string; topics: string[] };
export type Selection = { year: string; topic: string; role: string; region: string };

export function locate(data: Archive) {
  const places = new Map(data.geography.map(g => [g.id, g]));
  return data.events.flatMap(event => {
    const place = event.location && places.get(event.location);
    if (!place || !place.region) return [];
    const point: MapPoint = {
      id: event.id, region: place.region, role: place.role,
      year: event.on.slice(0, 4), topics: event.topics ?? [],
    };
    return [{ event, place, point }];
  }).sort((a,b) => b.event.on.localeCompare(a.event.on) || a.event.id.localeCompare(b.event.id));
}

// A country selection narrows the evidence list. Keep other countries in
// context on the map, using only the current year, topic and location role.
export function groupEvents(points: MapPoint[], pick: Selection) {
  const counts = new Map<string, number>();
  const visible = new Set<string>();
  const seen = new Set<string>();
  for (const point of points) {
    if ((pick.year && point.year !== pick.year) || (pick.role && point.role !== pick.role) ||
        (pick.topic && !point.topics.includes(pick.topic)) || seen.has(point.id)) continue;
    seen.add(point.id);
    counts.set(point.region,(counts.get(point.region) ?? 0)+1);
    if (!pick.region || point.region === pick.region) visible.add(point.id);
  }
  return { counts, visible, total: seen.size };
}

export function intensity(count: number) {
  return count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
}
