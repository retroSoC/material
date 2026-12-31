// The date part of a source is a calendar value. Never reinterpret it in
// the reader's time zone or substitute a batch approval timestamp.
export type NewsPeriod = 'day' | 'week' | 'month';
export type DateWindow = {since:string; until:string};
export type NewsWindow = DateWindow & {period:NewsPeriod};

export function isDay(value:string) {
  return /^[1-9]\d{3}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0,10)===value;
}

function offset(day:string, n:number) {
  return new Date(Date.parse(day) + n*86400000).toISOString().slice(0,10);
}

export function calendarWindow(period:NewsPeriod, until:string):NewsWindow {
  if(!isDay(until))throw Error('Invalid news date');
  const since=period==='day'?until:period==='week'?offset(until,-6):until.slice(0,7)+'-01';
  return {period,since,until};
}

function monthEnd(date:string) {
  const d=new Date(date.slice(0,7)+'-01');
  d.setUTCMonth(d.getUTCMonth()+1,0);
  return d.toISOString().slice(0,10);
}

export function classify(date:string|undefined, range:DateWindow) {
  if(!date)return 'undated';
  const start=date.length===4?date+'-01-01':date.length===7?date+'-01':date;
  const end=date.length===4?date+'-12-31':date.length===7?monthEnd(date):date;
  if(end<range.since)return 'past';
  if(start>range.until)return 'future';
  return start<range.since || end>range.until?'uncertain':'in';
}

// null is the legacy list. false is a malformed request and must never
// silently widen to the legacy list, including after changing language.
export function readWindow(query:URLSearchParams):NewsWindow|null|false {
  if(!query.has('period')&&!query.has('until'))return null;
  const period=query.get('period'), until=query.get('until');
  if(query.getAll('period').length!==1 || query.getAll('until').length!==1 ||
    (period!=='day'&&period!=='week'&&period!=='month') || !until || !isDay(until) ||
    query.get('year') || query.getAll('year').length>1 || query.getAll('yearBasis').length>1 ||
    (query.has('yearBasis')&&!['event','published'].includes(query.get('yearBasis')!)))return false;
  return calendarWindow(period,until);
}

// Skip empty intervals using actual eligible dates. Seven-day windows stay
// aligned with the chosen cutoff. A partial month can advance to month end.
export function neighbors(dates:Iterable<string>, range:NewsWindow) {
  let previous:string|undefined, next:string|undefined;
  for(const date of dates) {
    if(date.length!==10 && !(date.length===7 && range.period==='month'))continue;
    let target=date;
    if(range.period==='week'){
      const weeks=Math.ceil((Date.parse(date)-Date.parse(range.until))/(7*86400000));
      target=offset(range.until,weeks*7);
    }
    if(range.period==='month'){
      target=monthEnd(date);
      if(date<=range.until && target>range.until && date.length===10)continue;
    }
    if(!isDay(target))continue;
    if(target<range.since && (!previous || previous<target))previous=target;
    if(target>range.until && (!next || next>target))next=target;
  }
  return {previous,next};
}
