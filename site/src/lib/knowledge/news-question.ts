import type {Language} from '../../../../schemas/archive';
import {isDay,type NewsPeriod} from '../news-window';
import {firstNewsIndex,newsWindow,reportIndex,reportsForEvent} from '../report-index';
import type {Library} from './library';
import type {KnowledgeResult} from './answer';

export function newsQuestion(db:Library,input:string,lang:Language):KnowledgeResult|undefined{
  const q=input.normalize('NFKC').trim().toLowerCase().replace(/[?。!]+$/,'').trim();
  const t=(zh:string,tw:string,en:string,ja:string)=>({zh,'zh-tw':tw,en,ja})[lang];
  const reject=(note:string):KnowledgeResult=>({status:'insufficient',note,claims:[],candidates:[]});
  const compare=q.match(/^(?:compare reports|(?:对读|比较)(?:报道|来源)|(?:比對|比較)(?:報導|來源)|記事比較)\s+([a-z][a-z0-9-]*)$/);
  const latest=/^(?:最近七天有哪些报道|最近七天有哪些報導|latest 7 days of news|最新記事までの7日間のニュース)$/.test(q);
  const day=q.match(/^(?:news on |reports on )?(\d{4}-\d\d-\d\d)(?:\s*有哪些(?:报道|報導|新闻|新聞)|のニュース)?$/);
  const week=q.match(/^(?:news for 7 days through |截至\s*|直近7日間のニュース\s*)(\d{4}-\d\d-\d\d)(?:\s*的七天(?:新闻|新聞|报道|報導))?$/);
  const month=q.match(/^(?:news in (\d{4})-(\d\d)|(\d{4})\s*年\s*(\d{1,2})\s*月(?:有哪些(?:开源芯片|開源晶片)?(?:报道|報導|新闻|新聞)|のニュース))$/);
  const command=q.match(/^(?:reports|报道查询|報導查詢|記事検索)\s+(day|week|month)\s+(\d{4}-\d\d-\d\d)(?:\s+(published|event))?$/);
  const requested=compare||latest||command||month||week||(day&&day[1]!==q);
  if(!requested&&!/^(?:compare reports|对读报道|比對報導|記事比較|reports (?:day|week|month)|报道查询|報導查詢|記事検索|news (?:on|in|for))\b/u.test(q))return;
  if(db.revision<firstNewsIndex)return reject(t('此版没有新闻索引。','這個版本沒有新聞索引。','News index unavailable in this edition.','この版には記事索引がありません。'));
  const invalid=()=>reject(t('请核对日期或事件 ID，使用单日、七天或按月查询。','請確認日期或事件 ID，使用單日、七天或按月查詢。','Check the date or event ID. Use day, week or month.','日付または出来事 ID を確認し、日別、7日間、月別で検索してください。'));
  if(!requested)return invalid();
  const data=reportIndex(db.data);
  const revision=db.revision;
  if(compare){
    const event=compare[1];
    if(!db.events.has(event))return invalid();
    const rows=reportsForEvent(data,event,lang);
    if(rows.length<2)return reject(t('收录的报道不足两篇，无法对读。','收錄的報導不足兩篇，無法比對。','Fewer than two reports are on file for this event.','この記事の比較に必要な2件の報道がありません。'));
    const claims=rows.map(r=>({
      id:r.id,revision,text:r.claim&&r.limit?r.claim+' '+r.limit:t('关系待核','關係待查','Relationship unreviewed','関係は未確認'),
      evidence:db.evidence(r.id,lang),
    }));
    return {status:'qualified',total:rows.length,claims,candidates:rows.slice(0,3).map(r=>r.id),
      comparisonEvent:event,reportIds:rows.map(r=>r.id),
      note:t('报道可能共用同一出处。请按每篇能支持的结论核对。','報導可能共用同一出處。請逐篇核對可佐證的內容。',
        'Reports may share a source. Check the scope of each claim.','同じ出典を参照する場合があります。記事ごとに裏付けられる範囲を確認してください。')};
  }
  const period:NewsPeriod=command?command[1] as NewsPeriod:latest||week?'week':month?'month':'day';
  const basis=command?.[3]==='event'?'event':'published';
  let until=command?.[2]??week?.[1]??day?.[1];
  if(latest)until=data.reports.flatMap(r=>r.published&&isDay(r.published)?[r.published]:[]).sort().at(-1);
  if(month){
    const first=(month[1]??month[3])+'-'+(month[2]??month[4]).padStart(2,'0')+'-01';
    if(!isDay(first))return invalid();
    const end=new Date(first);
    end.setUTCMonth(end.getUTCMonth()+1,0);
    until=end.toISOString().slice(0,10);
  }
  if(!until||!isDay(until))return invalid();
  const window=newsWindow(data,period,until,basis);
  const {reports:n,related:m,started:k}=window.counts;
  const params=new URLSearchParams({period,until});
  if(basis==='event')params.set('yearBasis','event');
  const key=basis==='event'?t('事件起始日','事件起始日','Event start','出来事の開始日'):t('原文发布日','原文發布日','Publication date','記事の公開日');
  const note=key+' · '+window.since+' – '+until+' · '+
    t(n+' 篇报道，关联 '+m+' 个事件。同期全库有 '+k+' 个事件开始。',n+' 篇報導，關聯 '+m+' 個事件。同期全庫有 '+k+' 個事件開始。',
      'Reports: '+n+'. Linked events: '+m+'. Event starts across the archive: '+k+'.',
      '記事 '+n+' 件、関連する出来事 '+m+' 件。全体で期間中に始まった出来事は '+k+' 件。')+
    (n>5?t('以下列出前 5 篇。','以下列出前 5 篇。',' Showing the first five.','最初の5件を表示します。'):n?'':t('仅限已收录且能确定归期的记录。','僅限已收錄且能確定期間的紀錄。',' Only dated records on file are counted.','対象期間を特定できる収録記事のみを集計しています。'));
  const claims=window.reports.slice(0,5).map(r=>{
    const item=db.data.news.find(n=>n.id===r.id)!;
    const original=db.evidence(r.id,lang);
    if(basis==='published')return {id:r.id,revision,text:item.summary[lang],evidence:original};
    // A single report can span dates. Cite only the matching events, while
    // keeping the report's source first for correction and publication dates.
    const evidence=new Map(original.map(ref=>[ref.id,ref]));
    const text=r.events.map(id=>{
      const event=db.events.get(id)!;
      for(const ref of db.evidence(id,lang))evidence.set(ref.id,ref);
      return event.on+' · '+event.title[lang];
    }).join(' / ');
    return {id:r.id,revision,text,evidence:[...evidence.values()]};
  });
  return {status:n?'answered':'qualified',total:n,reportIds:window.reports.map(r=>r.id),
    reportEvents:Object.fromEntries(window.reports.map(r=>[r.id,r.events])),
    newsQuery:params.toString(),newsCounts:window.counts,claims,candidates:claims.slice(0,3).map(c=>c.id),note};
}
