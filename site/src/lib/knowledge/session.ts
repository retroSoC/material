import { foldChinese } from '../chinese-query';
import type { Language } from '../../../../schemas/archive';
import { readEdition, type Verified } from '../read-edition';
import { knowledge } from './library';
import { answer } from './answer';
import { makeIndex, title } from './search';
import { offers,suggestions, type ReadingLink } from '../follow-links';
import { href } from '../i18n';

export function buildEngine({data,delta,kits,subjects,languages,answerLanguage}:Verified) {
  const db=knowledge(data,delta,undefined,kits,subjects);
  const index=makeIndex(db);
  function recordPath(id:string,lang:Language) {
    const {group,record:row}=db.record(id);
    if ('measure' in row) return href(lang,'tapeouts/'+row.shuttle);
    if (group==='geography') return href(lang,'atlas')+('region' in row && row.region?'?region='+row.region:'');
    if (group==='sources') return href(lang,'sources')+'#'+id;
    return href(lang,(group==='entities'?'wiki':group)+'/'+id);
  }
  function ask(question:string,lang:Language) {
    if ((lang === 'zh-tw' || lang === 'ja') && !languages?.includes(lang)) throw Error('Translation unavailable in this edition');
    if(answerLanguage && lang!==answerLanguage)throw Error('Answer language changed');
    const q=question.trim();
    if (!q || q.length>240) throw Error('Invalid question length');
    const result=answer(db,index,q,lang);
    const links:ReadingLink[]=[];
    const event=result.claims[0] && db.events.get(result.claims[0].id);
    if(result.newsQuery||result.comparisonEvent){
      const label=({zh:'查看新闻归档','zh-tw':'查看新聞彙整',en:'View news archive',ja:'記事一覧を見る'})[lang];
      const comparison=result.comparisonEvent;
      links.push({kind:'selection',label:comparison?
        ({zh:'查看事件与报道','zh-tw':'檢視事件與報導',en:'View event and reports',ja:'出来事と記事を見る'})[lang]:label,
        path:comparison?href(lang,'events/'+comparison)+'#reports-'+comparison:href(lang,'news')+'?'+result.newsQuery});
      if(comparison)links.push(...offers(data.entities,[db.events.get(comparison)!],lang).slice(0,2));
    }else if(result.designQuery){
      links.push({kind:'selection',path:href(lang,'tapeouts')+'?'+result.designQuery+'#design-compare',
        label:({zh:'查看设计实例','zh-tw':'查看設計實例',en:'Explore designs',ja:'設計を確認'})[lang]+' · '+result.total});
      const key=result.designIds?.length===1?'design='+result.designIds[0]:undefined;
      if(key)links.push({kind:'preview',path:href(lang,'resources')+'?'+key+'#following',
        label:({zh:'此设计','zh-tw':'此設計',en:'This design',ja:'この設計'})[lang]});
    }else if(result.projectQuery){
      const compare=new URLSearchParams(result.projectQuery).has('compareProjects');
      const label=compare?(lang==='ja'?'プロジェクトを比較':lang==='en'?'Compare projects':lang==='zh-tw'?'比較專案':'对比项目'):
        (lang==='ja'?'該当するプロジェクト':lang==='en'?'Matching projects':lang==='zh-tw'?'符合的專案':'匹配的项目')+' · '+result.total;
      links.push({kind:'selection',label,path:href(lang,'landscape')+'?'+result.projectQuery+(compare?'#project-compare':'#directory')},
        {kind:'preview',label,path:href(lang,'resources')+'?'+result.projectQuery+'#following'});
    }else if(event && /^(?:locations? for|location evidence for|地点证据|地点|venue|institution|fabrication site|planned venue|会场|机构|制造地|计划会场)\s/i.test(foldChinese(q))){
      const params=new URLSearchParams({geo:db.geo(event).geo});
      links.push({kind:'selection',path:href(lang,'atlas')+'?'+params+'#atlas-'+event.id,label:lang === 'ja' ? '地図で確認' : lang === 'zh-tw' ? '在地圖核對' : lang === 'zh' ? '在地图核对' : 'Check in Atlas'});
    } else if (result.subject) {
      const p=new URLSearchParams(result.subject).toString();
      links.push({kind:'selection',path:href(lang,'timeline')+'?'+p,label:lang === 'ja' ? 'すべての出来事' : lang === 'zh-tw' ? '檢視全部事件' : lang === 'zh' ? '查看全部事件' : 'View events'},
        {kind:'preview',path:href(lang,'resources')+'?'+p+'#following',label:lang === 'ja' ? 'この項目と選択した関係をフォロー' : lang === 'zh-tw' ? '此條目和關係' : lang === 'zh' ? '此对象和关系' : 'This entry and role'});
    } else if ('selection' in result && result.selection) {
      const {key,ids}=result.selection;
      const tech=key==='uses';
      links.push({kind:'selection',
        path:href(lang,tech?'landscape':'tapeouts')+'?'+key+'='+ids.join(',')+(tech?'#technical-links':''),
        label:tech?(lang === 'ja' ? '該当する設計例' : lang === 'zh-tw' ? '檢視技術交集' : lang === 'zh' ? '查看技术交集' : 'View matching cases')+' · '+result.total:(lang === 'ja' ? '選択したシャトルを比較' : lang === 'zh-tw' ? '比較所選批次' : lang === 'zh' ? '对比所选批次' : 'Compare these runs')});
    } else if (result.status!=='insufficient' && !result.comparison && !result.configuration) {
      links.push(...suggestions(data,result.claims.map(c=>c.id),lang));
    }
    return {revision:db.revision,...result,newsLinks:result.reportIds?links:undefined,claims:result.claims.map((c,i)=>{
      const entry=db.entries.get(c.id)!;
      const record=entry.row;
      // A technical edge can cite just a source file. Only attach a date
      // when this answer also carries the evidence for the dated record.
      const refs=new Set(c.evidence.map(ref=>ref.id));
      const date='on' in record && record.sources.every(id=>refs.has(id))
        ? record.on+(record.end?' – '+record.end:'')
        : 'events' in record ? c.evidence.find(ref=>ref.id===record.source)?.published : undefined;
      const name='measure' in record ? db.runs.get(record.shuttle)!.name+(lang === 'ja' ? ' · 応募件数' : lang === 'zh-tw' ? ' · 投稿指標' : lang === 'zh' ? ' · 投稿指标' : ' · Submissions'):
        title(entry,lang);
      const path=c.designId?recordPath(c.id,lang)+'#design-'+c.designId:result.projectIds && entry.group==='entities'?recordPath(c.id,lang)+'#assessment':entry.group==='geography' && event
        ? href(lang,'events/'+event.id)+'#'+c.evidence[0].id : recordPath(c.id,lang);
      const report='events' in record && result.reportIds?record:undefined;
      const scope=result.reportEvents?.[c.id];
      const compareEvents=report?scope?.flatMap(id=>
        data.news.some(n=>n.id!==c.id&&n.events.includes(id))?
          [{id,title:db.events.get(id)!.title[lang]}]:[]):undefined;
      const selected=result.comparisonEvent??(scope?.length===1?scope[0]:undefined);
      const correction=report?recordPath(c.id,lang)+(selected?'?reportEvent='+selected:'')+'#correction':undefined;
      return {...c,links:i===0?links:[],path,date,group:entry.group,name,compareEvents,correction};
    })};
  }
  return {ask};
}
export type Answer = ReturnType<ReturnType<typeof buildEngine>['ask']>;

// A session owns at most one verified snapshot and one in-flight read.
// Neither prompts nor results are cached. Each subsequent question checks
// the root again, and a failed check evicts all in-memory edition data.
export function createSession(revision:number) {
  type Ready={snapshot:Verified; engine:ReturnType<typeof buildEngine>};
  let ready:Ready|undefined;
  let pending:Promise<Ready>|undefined;
  let current:AbortController|undefined;
  function clear() {
    current?.abort();
    current=undefined;
    pending=undefined;
    ready=undefined;
  }
  let locale:Language|undefined;
  function prepare(lang:Language) {
    if(revision>=109 && locale!==lang){
      clear();
      locale=lang;
    }
    if (pending) return pending;
    const ctrl=new AbortController();
    current=ctrl;
    const timer=setTimeout(()=>ctrl.abort(),15000);
    pending=readEdition(revision,ctrl.signal,ready?.snapshot,locale).then(snapshot=>{
      if (ctrl.signal.aborted || current!==ctrl) throw Error('Cancelled');
      return ready ??= {snapshot,engine:buildEngine(snapshot)};
    }).catch(error=>{
      if(current===ctrl) clear();
      throw error;
    }).finally(()=>{
      clearTimeout(timer);
      if(current===ctrl) pending=undefined;
    });
    return pending;
  }
  async function ask(question:string,lang:Language) {
    const verified=await prepare(lang);
    if (ready!==verified) throw Error('Cancelled');
    return verified.engine.ask(question,lang);
  }
  return {ask,clear};
}
