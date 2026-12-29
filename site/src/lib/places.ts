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

export const geoLabels = {
  all:{zh:'全部事件', 'zh-tw':'全部事件',en:'All events', ja: 'すべての出来事'},
  located:{zh:'已定位', 'zh-tw':'已定位',en:'Located', ja: '場所を確認済み'},
  online:{zh:'线上活动', 'zh-tw':'線上活動',en:'Online', ja: 'オンライン開催'},
  planned:{zh:'仅计划会场', 'zh-tw':'僅有預定會場',en:'Planned only', ja: '予定会場のみ'},
  insufficient:{zh:'证据不足', 'zh-tw':'證據不足',en:'Insufficient evidence', ja: '根拠不足'},
} as const;
export type GeoGroup = Exclude<keyof typeof geoLabels,'all'>;
export const geoGroups=Object.keys(geoLabels) as (keyof typeof geoLabels)[];
export const placeRoles=['venue','institution','author','foundry'] as const;
export type GeoFilter = {region?:string; placeRole?:string; geo?:string};
export type GeoInfo = {geo:GeoGroup; pairs:string[]};

// The first confirmed link takes precedence over any unconfirmed venue.
// Match a country and its role on the same link, never across co-authors.
export function geography(event:Milestone, index:PlaceIndex):GeoInfo {
  const pairs=documentedPlaces(event,index).map(p=>p.region+'/'+p.role);
  const status=event.placeReview?.status;
  return {geo:pairs.length?'located':status==='online'||status==='planned'?status:'insufficient',pairs};
}

export function matchesGeo(info:GeoInfo, f:GeoFilter) {
  if(f.geo && f.geo!=='all' && info.geo!==f.geo) return false;
  if(f.region==='unknown') return !f.placeRole && !info.pairs.length;
  if(!f.placeRole && !f.region) return true;
  return info.pairs.some(pair=>{
    const [region,role]=pair.split('/');
    return (!f.region||region===f.region) && (!f.placeRole||role===f.placeRole);
  });
}

// Planned links are returned for explanation only. Region indexes and
// country queries exclusively consume documented links.
export function locationRows(data:Archive) {
  const index=placeIndex(data);
  return data.events.map(event=>{
    const links=event.location ? [{place:event.location,status:'documented' as const}] : event.placeLinks??[];
    return {id:event.id,year:event.on.slice(0,4),topics:event.topics??[],
      ...geography(event,index),review:event.placeReview??null,
      links:links.flatMap(link=>{
        const place=index.get(link.place);
        return place?[{...link,region:place.region??null,role:place.role,sources:place.sources}]:[];
      })};
  });
}
