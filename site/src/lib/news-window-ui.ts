import type {Language} from '../../../schemas/archive';
import {calendarWindow,classify,isDay,neighbors,readWindow,type NewsPeriod} from './news-window';
import type {byEvent} from './coverage';
import {href} from './i18n';

type Selection=ReturnType<typeof byEvent>;

export function setupNewsWindow(form:HTMLFormElement,lang:Language,change:()=>void){
  const root=form.querySelector<HTMLElement>('[data-news-window]');
  if(!root)return;
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const t=(zh:string,tw:string,en:string,ja:string)=>({zh,'zh-tw':tw,en,ja})[lang];
  const latest=root.dataset.latest??'';
  const starts:[string,number][]=JSON.parse(root.dataset.starts!);
  const eventLatest=starts.map(([date])=>date).filter(isDay).sort().at(-1)??latest;
  const year=form.querySelector<HTMLSelectElement>('select[name=year]')!;
  const eventBasis=form.querySelector<HTMLInputElement>('[name=yearBasis][value=event]')!;
  const controls=get('.window-controls');
  const until=get<HTMLInputElement>('[data-until]');
  const previous=get<HTMLButtonElement>('[data-earlier]');
  const next=get<HTMLButtonElement>('[data-later]');
  const periods=[...root.querySelectorAll<HTMLButtonElement>('[data-news-period]')];
  const jump=root.querySelector<HTMLButtonElement>('[data-latest-week]');
  let range:ReturnType<typeof readWindow>=null;
  let unit:NewsPeriod='week';

  function choose(period:NewsPeriod,day:string){
    year.value='';
    unit=period;
    range=isDay(day)?calendarWindow(period,day):false;
    change();
  }
  for(const button of periods)button.onclick=()=>{
    const period=button.dataset.newsPeriod as NewsPeriod|'';
    if(!period){year.value='';range=null;change();return}
    choose(period,range?range.until:(eventBasis.checked?eventLatest:latest));
  };
  if(jump)jump.onclick=()=>{
    form.querySelector<HTMLInputElement>('[name=yearBasis][value=published]')!.checked=true;
    choose('week',latest);
  };
  // The native picker emits partial input while the reader edits the year.
  until.addEventListener('input',e=>e.stopPropagation());
  until.onchange=()=>choose(unit,until.value);
  year.addEventListener('input',()=>{range=null});
  form.addEventListener('reset',()=>{range=null});

  function render(params:URLSearchParams,selection?:Selection){
    const active=range!==null;
    get('.window-info').hidden=!active;
    controls.hidden=!active;
    for(const button of periods)button.setAttribute('aria-pressed',String(
      !year.value && button.dataset.newsPeriod===(active?unit:'')));
    const span=get('[data-span]'),tally=get('[data-tally]'),all=get('[data-start-count]');
    const note=get('[data-window-note]'),extra=get<HTMLDetailsElement>('[data-omitted]');
    const list=get('ul');
    list.replaceChildren();
    extra.hidden=true;
    if(!active)return;
    until.value=range?range.until:'';
    until.setAttribute('aria-invalid',String(range===false));
    if(!range||!selection){
      previous.disabled=next.disabled=true;
      span.textContent=t('时段无效，请选择日期或切回全部。','期間無效，請選擇日期或切回全部。',
        'Invalid range. Choose a date or select All dates.','期間が正しくありません。日付を選ぶか「すべて」に戻してください。');
      tally.textContent=all.textContent='';
      note.hidden=true;
      return;
    }
    const {since,until:end}=range;
    const move=neighbors(selection.dates,range);
    previous.title=move.previous??'';
    next.title=move.next??'';
    previous.disabled=!move.previous;
    next.disabled=!move.next;
    previous.onclick=()=>{if(move.previous)choose(unit,move.previous)};
    next.onclick=()=>{if(move.next)choose(unit,move.next)};
    const byOccurrence=params.get('yearBasis')==='event';
    const label=byOccurrence?t('事件起始日','事件起始日','Event start','出来事の開始日'):
      t('原文发布日','原文發布日','Published','記事の公開日');
    span.textContent=label+' · '+(since===end?end:since+' – '+end);
    const {count:n,groups}=selection;
    const m=groups.length;
    tally.textContent=t(n+' 篇报道 · '+m+' 个关联事件',n+' 篇報導 · '+m+' 個關聯事件',
      n+(n===1?' report':' reports')+' · '+m+(m===1?' linked event':' linked events'), '記事 '+n+' 件 · 関連する出来事 '+m+' 件');
    const selected=range;
    const total=starts.reduce((sum,[date,n])=>sum+(classify(date,selected)==='in'?n:0),0);
    all.textContent=t('同期全库事件 '+total,'同期全庫事件 '+total,'Archive-wide event starts · '+total,'同期間に始まった出来事（全体） '+total+' 件');
    note.hidden=!!n;
    note.textContent=t('这段时间没有收录符合条件的报道。可用左右箭头跳到有记录的时段。','這段期間沒有收錄符合條件的報導。可用左右箭頭前往有紀錄的期間。',
      'No matching reports on file for this period. Use the arrows to skip empty periods.',
      'この期間に該当する記事は収録されていません。矢印で記録のある期間に移動できます。');
    const omitted=[...selection.omitted.values()];
    if(omitted.length){
      extra.hidden=false;
      get('summary').textContent=t('日期不详或跨界，未计入','日期不詳或跨期，未計入',
        'Unknown or imprecise dates excluded','日付を特定できず集計対象外')+' · '+omitted.length;
      for(const item of omitted){
        const li=document.createElement('li'),a=document.createElement('a');
        a.textContent=(item.date||t('未注明日期','未註明日期','Undated','日付不明'))+' · '+item.title;
        a.href=href(lang,(item.event?'events/':'news/')+item.id);
        a.className='window-source';
        a.id='entry-omitted-'+item.id;
        li.append(a);list.append(li);
      }
    }
  }

  return {
    restore(params:URLSearchParams){
      range=readWindow(params);
      unit=range?range.period:'week';
    },
    append(params:URLSearchParams){
      if(range===false)params.set('period','invalid');
      if(range){params.set('period',range.period);params.set('until',range.until)}
    },
    render,
  };
}
