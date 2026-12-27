import type { Language } from '../../../../schemas/archive';
import { readEdition, type Verified } from '../read-edition';
import { knowledge } from './library';
import { answer } from './answer';
import { makeIndex, title } from './search';
import { suggestions, type ReadingLink } from '../follow-links';
import { href } from '../i18n';

export function buildEngine({data,delta,kits,subjects}:Verified) {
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
    const q=question.trim();
    if (!q || q.length>240) throw Error('Invalid question length');
    const result=answer(db,index,q,lang);
    const links:ReadingLink[]=[];
    if (result.subject) {
      const p=new URLSearchParams(result.subject).toString();
      links.push({kind:'selection',path:href(lang,'timeline')+'?'+p,label:lang==='zh'?'查看全部事件':'View events'},
        {kind:'preview',path:href(lang,'resources')+'?'+p+'#following',label:lang==='zh'?'此对象和关系':'This entry and role'});
    } else if ('selection' in result && result.selection) {
      const {key,ids}=result.selection;
      const tech=key==='uses';
      links.push({kind:'selection',
        path:href(lang,tech?'landscape':'tapeouts')+'?'+key+'='+ids.join(',')+(tech?'#technical-links':''),
        label:tech?(lang==='zh'?'查看技术交集':'View matching cases')+' · '+result.total:(lang==='zh'?'对比所选批次':'Compare these runs')});
    } else if (result.status!=='insufficient' && !result.comparison && !result.configuration) {
      links.push(...suggestions(data,result.claims.map(c=>c.id),lang));
    }
    return {revision:db.revision,...result,claims:result.claims.map((c,i)=>{
      const entry=db.entries.get(c.id)!;
      const record=entry.row;
      // A technical edge can cite just a source file. Only attach a date
      // when this answer also carries the evidence for the dated record.
      const refs=new Set(c.evidence.map(ref=>ref.id));
      const date='on' in record && record.sources.every(id=>refs.has(id))
        ? record.on+(record.end?' – '+record.end:'')
        : 'events' in record ? c.evidence.find(ref=>ref.id===record.source)?.published : undefined;
      const name='measure' in record ? db.runs.get(record.shuttle)!.name+(lang==='zh'?' · 投稿指标':' · Submissions'):
        title(entry,lang);
      return {...c,links:i===0?links:[],path:recordPath(c.id,lang),date,group:entry.group,name};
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
  function prepare() {
    if (pending) return pending;
    const ctrl=new AbortController();
    current=ctrl;
    const timer=setTimeout(()=>ctrl.abort(),15000);
    pending=readEdition(revision,ctrl.signal,ready?.snapshot).then(snapshot=>{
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
    const verified=await prepare();
    if (ready!==verified) throw Error('Cancelled');
    return verified.engine.ask(question,lang);
  }
  return {ask,clear};
}
