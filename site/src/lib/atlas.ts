import type { Archive } from '../../../schemas/archive';
import { documentedPlaces, placeIndex, type Place } from './places';

export type { Place };
export type MapPoint = { id: string; region: string; role: Place['role']; year: string; topics: string[] };
export type Selection = { year: string; topic: string; role: string; region: string };

export function locate(data: Archive) {
  const places = placeIndex(data);
  return data.events.flatMap(event=>documentedPlaces(event,places).map(place=>{
    const point: MapPoint = {
      id: event.id, region: place.region!, role: place.role,
      year: event.on.slice(0,4), topics: event.topics ?? [],
    };
    return {event,place,point};
  })).sort((a,b) => b.event.on.localeCompare(a.event.on) || a.event.id.localeCompare(b.event.id));
}

export function matchesScope(point: Pick<MapPoint,'year'|'topics'>, pick: Pick<Selection,'year'|'topic'>) {
  return (!pick.year || point.year===pick.year) && (!pick.topic || point.topics.includes(pick.topic));
}

// Compute each subtotal independently. Neither a second role in one country
// nor a second European co-author should inflate its respective subtotal.
export function groupEvents(points: MapPoint[], pick: Selection) {
  const byRegion = new Map<string,Set<string>>();
  const visible = new Set<string>();
  const seen = new Set<string>();
  for (const point of points) {
    if (!matchesScope(point,pick) || (pick.role && point.role!==pick.role)) continue;
    const ids = byRegion.get(point.region) ?? new Set<string>();
    ids.add(point.id);
    byRegion.set(point.region,ids);
    seen.add(point.id);
    if (!pick.region || point.region===pick.region) visible.add(point.id);
  }
  const counts = new Map([...byRegion].map(([code,ids])=>[code,ids.size]));
  return { counts, visible, total: seen.size };
}

export function intensity(count: number) {
  return count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
}
