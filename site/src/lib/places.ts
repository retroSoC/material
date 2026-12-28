import type { Archive, Milestone } from '../../../schemas/archive';

export type Place = Archive['geography'][number];
export type PlaceIndex = ReadonlyMap<string,Place>;
export function placeIndex(data: Archive) {
  return new Map(data.geography.map(place=>[place.id,place]));
}

// A plan can cite a real place without proving that the event took place there.
export function documentedPlaces(event: Milestone, index: PlaceIndex) {
  const ids = event.location ? [event.location] :
    (event.placeLinks??[]).filter(link=>link.status==='documented').map(link=>link.place);
  return ids.flatMap(id=>{
    const place=index.get(id);
    return place?.region ? [place] : [];
  });
}

export function eventRegions(event: Milestone, index: PlaceIndex) {
  const regions = new Set(documentedPlaces(event,index).map(place=>place.region!));
  return regions.size ? [...regions] : ['unknown'];
}
