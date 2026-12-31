import {describe,expect,test} from 'vitest';
import {signedNews,newsAudit} from '../tools/news-audit';
import {calendarWindow,classify,neighbors,readWindow} from '../site/src/lib/news-window';
import {bounds} from '../site/src/lib/report-period';
import {byEvent} from '../site/src/lib/coverage';
import {listParams,matches} from '../site/src/lib/browse';
import {archive,relatedEvents,reports,source} from '../site/src/lib/catalog';
import {metadata} from '../site/src/lib/records';

test('frozen v112 reports, original sources, coverage and event starts', {timeout:30000},()=>{
  const audit=signedNews(112);
  expect(audit.inventoryDigest).toBe('2d927c5f16cc7fa1bdd4b750b843af95c077ecb5bc3a75c7f46fb300ebc558a7');
  expect(audit.counts).toEqual({
    reports:198,sources:198,edges:220,multiEvent:21,events:507,covered:214,multiReport:6,
    withoutReport:293,precision:{day:192,month:0,year:4,undated:2},days:173,
    singleReportDays:158,latest:'2026-12-24',
  });
  expect(audit.exceptions).toEqual(['ics55-news','magic-news','openram-news','pico-2022-news','pico-2023-news','yanqihu-silicon']);
  expect(audit.windows.map(w=>[w.reports.length,w.relatedEvents.length,w.started.length,w.uncertainStarts.length]))
    .toEqual([[5,5,9,4],[13,14,22,4],[25,29,67,2],[0,0,0,4]]);
  for(const row of audit.reports)for(const id of row.events)
    expect(audit.events.find(e=>e.id===id)?.reports).toContain(row.id);
});

test('strict review inventory rejects missing sources and repeated or broken event links',()=>{
  const row=archive.news[0];
  for(const edit of [{source:'missing'},{events:[]},{events:['missing']},{events:[...row.events,...row.events]}])
    expect(()=>newsAudit({...archive,news:[{...row,...edit}]})).toThrow();
});

describe('calendar boundaries independent of browser time zone',()=>{
  test('inclusive ranges retain the editorial week, month, year and Blit rules',()=>{
    expect(bounds('day','2024-02-29')).toEqual({since:'2024-02-29',until:'2024-02-29'});
    expect(bounds('week','2026-01-03').since).toBe('2025-12-28');
    expect(bounds('month','2024-02-27').since).toBe('2024-02-01');
    expect(bounds('blit','2024-02-27')).toEqual(bounds('month','2024-02-27'));
    expect(bounds('year','2024-02-27').since).toBe('2024-01-01');
    expect(classify('2024-02',bounds('month','2024-02-28'))).toBe('uncertain');
    expect(classify('2024-02',bounds('month','2024-02-29'))).toBe('in');
    expect(classify('2024',bounds('week','2024-12-31'))).toBe('uncertain');
    expect(classify(undefined,bounds('week','2024-12-31'))).toBe('undated');
    expect(classify('2025-12-28',bounds('week','2026-01-03'))).toBe('in');
    expect(classify('2025-12-27',bounds('week','2026-01-03'))).toBe('past');
  });
  test('skip empty periods without scanning years of empty days',()=>{
    const days=['2022','2024-02','2024-02-01','2024-03-13','2024-04-05'];
    expect(neighbors(days,calendarWindow('day','2024-03-13'))).toEqual({previous:'2024-02-01',next:'2024-04-05'});
    expect(neighbors(days,calendarWindow('month','2024-03-12'))).toEqual({previous:'2024-02-29',next:'2024-03-31'});
    expect(neighbors(['2025-12-21','2026-01-04'],calendarWindow('week','2026-01-03')))
      .toEqual({previous:'2025-12-27',next:'2026-01-10'});
  });
  test('a broken date link cannot turn into a broader valid request',()=>{
    const week='period=week&until=2026-12-24';
    for(const raw of ['period=day','until=2026-12-24','period=x&until=2026-02-02',
      'period=month&until=2026-02-29','period=day&until=2026-12','period=&until=',
      ...['year=2026','yearBasis=x','period=day','until=','yearBasis=event&yearBasis=published'].map(q=>week+'&'+q)]){
      const params=listParams(new URLSearchParams(raw));
      expect(readWindow(params),raw).toBe(false);
      expect(readWindow(listParams(params)),raw).toBe(false);
      expect(matches(metadata(reports[0]),params)).toBe(false);
    }
    expect(readWindow(listParams(new URLSearchParams('year=2024')))).toBeNull();
  });
});

test('report and event views agree on distinct IDs, date precision and same-event constraints',()=>{
  const stories=reports.map(n=>({
    id:n.id,title:n.title.en,author:source(n.source).author,date:source(n.source).published,
    pending:false,meta:metadata(n),
    links:relatedEvents(n).map(e=>({id:e.id,on:e.on,title:e.title.en,text:metadata(n,e).text})),
  }));
  for(const row of newsAudit(archive).windows){
    for(const basis of ['event','published']){
      const p=listParams(new URLSearchParams({period:row.period,until:row.until,yearBasis:basis}));
      const shown=byEvent([...stories,stories[0]],p);
      const records=stories.filter(s=>matches(s.meta,p)).map(s=>s.id).sort();
      expect([...shown.ids].sort()).toEqual(records);
      if(basis==='published'){
        expect(shown.groups.map(g=>g.event.id).sort()).toEqual(row.relatedEvents);
        expect(records).toEqual(row.reports);
      }
    }
  }
  const has=(q:string)=>byEvent(stories,listParams(new URLSearchParams(q))).ids.has('librelane-news');
  expect(has('period=month&until=2024-02-29&yearBasis=event')).toBe(true);
  expect(has('period=month&until=2024-02-29&yearBasis=event&topic=community')).toBe(false);
  expect(has('period=month&until=2024-02-29')).toBe(false);
});
