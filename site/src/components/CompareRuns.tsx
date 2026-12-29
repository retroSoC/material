import Trace from './Trace';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Language, Milestone } from '../../../schemas/archive';
import { tapeoutSummary, type RunRecord } from '../../../tools/tapeouts';
import { href } from '../lib/i18n';
import { displayState, processLabel, runLabels, stageNames } from '../lib/shuttles';
import { changeSelection, selection } from '../lib/selections';
import { runParams } from '../lib/run-filters';
import '../styles/compare.css';

type Row = Pick<RunRecord,'run'|'dates'|'metric'> & {
  host?: string;
  window: Pick<Milestone,'id'|'kind'|'on'>[];
};
type Citation = {id:string; name:string; grade:string; url:string};

export default function CompareRuns({rows,citations,lang}:{rows:Row[]; citations:Citation[]; lang:Language}) {
  const zh = lang !== 'en';
  const [query,setQuery] = useState('');
  const [today,setToday] = useState('');
  const chooser = useRef<HTMLSelectElement>(null);
  useEffect(()=>{
    const restore=()=>{
      setQuery(location.search);
      setToday(new Date().toISOString().slice(0,10));
    };
    const events=['pageshow','popstate','archivechange'];
    events.forEach(event=>window.addEventListener(event,restore));
    restore();
    document.addEventListener('visibilitychange',restore);
    return ()=>{
      events.forEach(event=>window.removeEventListener(event,restore));
      document.removeEventListener('visibilitychange',restore);
    };
  },[]);
  const params = runParams(new URLSearchParams(query));
  const available = new Map(rows.map(row=>[row.run.id,row]));
  const {ids,duplicate,unavailable,excess} = selection(params,'compare',new Set(available.keys()),3);
  const selected = ids.map(id=>available.get(id)!);
  const {submissions,measured} = tapeoutSummary(selected);
  const peak=Math.max(1,...selected.map(row=>row.metric?.value ?? 0));
  const unknown = ({ zh: '未知', 'zh-tw': '未知', en: 'Unknown', ja: '不明' })[lang];
  const na = ({ zh: '不适用', 'zh-tw': '不適用', en: 'N/A', ja: '対象外' })[lang];
  const stages = stageNames(lang);

  function update(next:string[]) {
    changeSelection('compare',next,params);
    requestAnimationFrame(()=>chooser.current?.focus());
  }
  function cite(id:string) {
    const item=citations.find(s=>s.id===id);
    return item && <a className="reference" href={item.url} key={id} target="_blank" rel="noopener noreferrer">
      {item.grade} · {item.name} ↗
    </a>;
  }
  function field(key:string,label:string,render:(row:Row)=>ReactNode) {
    return <div className="compare-field" data-field={key}>
      <dt>{label}</dt>
      {selected.map(row=><dd key={row.run.id} data-column={row.run.id}>
        <span className="column-label">{row.run.name}</span>{render(row)}
      </dd>)}
    </div>;
  }
  return <section id="compare" data-picked={ids.length} className="interactive" data-pagefind-ignore="">
    <div className="compare-bar">
      <h2><span>{({ zh: '批次对比', 'zh-tw': '批次比較', en: 'Compare runs', ja: 'シャトルを比較' })[lang]}</span> <small>{ids.length} / 3</small></h2>
      <select ref={chooser} aria-label={({ zh: '添加批次', 'zh-tw': '新增批次', en: 'Add a run', ja: 'シャトルを追加' })[lang]} value="" disabled={ids.length===3}
        onChange={e=>update([...ids,e.target.value])}>
        <option value="" disabled>{ids.length===3 ? (({ zh: '已选满', 'zh-tw': '已選滿', en: 'Selection full', ja: '選択数の上限です' })[lang]) :
          (({ zh: '添加批次（可选 2–3 个）', 'zh-tw': '新增批次（可選 2–3 個）', en: 'Add a run (choose 2–3)', ja: '比較するシャトルを追加（2～3件）' })[lang])}</option>
        {rows.map(({run})=><option key={run.id} value={run.id} disabled={ids.includes(run.id)}>{run.name}</option>)}
      </select>
      {selected.map(({run})=><button key={run.id} type="button" aria-label={(({ zh: '移除 ', 'zh-tw': '移除 ', en: 'Remove ', ja: '削除：' })[lang])+run.name}
        onClick={()=>update(ids.filter(id=>id!==run.id))}>{run.name} ×</button>)}
      {params.has('compare') && <button type="button" onClick={()=>update([])}>{({ zh: '清空', 'zh-tw': '清除', en: 'Clear', ja: 'すべて解除' })[lang]}</button>}
      <button type="button" data-share="" hidden={ids.length<2}><span aria-live="polite">{({ zh: '复制对比链接', 'zh-tw': '複製比較連結', en: 'Copy comparison link', ja: '比較ページのリンクをコピー' })[lang]}</span></button>
    </div>
    <div role="status">
      {duplicate && <p>{({ zh: '重复批次只计一次。', 'zh-tw': '重複批次只計一次。', en: 'Duplicate runs count once.', ja: '重複するシャトルは1件として扱います。' })[lang]}</p>}
      {unavailable && <p>{({ zh: '已跳过无效或本版不再收录的批次。', 'zh-tw': '已跳過無效或本版不再收錄的批次。', en: 'We skipped runs that are invalid or unavailable in this edition.', ja: '無効なシャトルやこの版にないシャトルは除外しました。' })[lang]}</p>}
      {excess && <p>{({ zh: '仅显示前 3 个有效批次。', 'zh-tw': '僅顯示前 3 個有效批次。', en: 'Only the first three eligible runs appear here.', ja: '有効なシャトルを先頭から3件まで表示します。' })[lang]}</p>}
      {ids.length===1 && <p>{({ zh: '再选一个批次即可对比。', 'zh-tw': '再選一個批次即可比較。', en: 'Select another run to compare.', ja: 'もう1件選ぶと比較できます。' })[lang]}</p>}
      {ids.length>=2 && <p className="compare-total">{({ zh: '投稿合计', 'zh-tw': '投稿合計', en: 'Total submissions', ja: '応募総数' })[lang]} <strong>{submissions ?? unknown}</strong></p>}
    </div>
    {ids.length>=2 && <>
      <div className="compare-summary" role="region" aria-label={({ zh: '批次对比表', 'zh-tw': '批次比較表', en: 'Run comparison table', ja: 'シャトル比較表' })[lang]}>
      <dl data-size={ids.length}>
        {field('name',({ zh: '批次', 'zh-tw': '批次', en: 'Run', ja: 'シャトル' })[lang],({run})=>
          <a href={href(lang,'tapeouts/'+run.id)+'?'+params.toString()}>{run.name} ↗</a>)}
        {field('submissions',({ zh: '投稿项目', 'zh-tw': '投稿專案', en: 'Submissions', ja: '応募件数' })[lang],({metric,run})=>metric ?
          <><strong>{metric.value}</strong><span className="compare-meter" aria-hidden="true">
            <i style={{width: (100 * metric.value / peak) + '%'}}/></span></> : run.status==='submitted'?unknown:na)}
        {field('status',({ zh: '状态', 'zh-tw': '狀態', en: 'Status', ja: '状況' })[lang],({run})=>{
          const state=displayState(run.status,run.call?.opens??'',run.call?.deadline??'',today);
          return <span className="run-state" data-state={state}>{runLabels[state][lang]}</span>;
        })}
        {field('host',({ zh: '母批次', 'zh-tw': '母批次', en: 'Host', ja: '親シャトル' })[lang],({run,host})=>host ?? (run.status==='host'?na:unknown))}
        {field('process',({ zh: '工艺', 'zh-tw': '製程', en: 'Process', ja: '製造プロセス' })[lang],row=><>
          {processLabel(row,lang)}
          {row.run.processSource && cite(row.run.processSource)}
        </>)}
        {(['submitted','fabricated','returned','tested','shipped'] as const).map(stage=>(
          <div className="compare-field" data-field={'by-'+stage} key={stage}>
            <dt>{stages[stage]}<span className="cutoff">{({ zh: '依据日期', 'zh-tw': '依據日期', en: ' · Evidence by', ja: ' · 確認日' })[lang]}</span></dt>
            {selected.map(({run})=>{
              const steps=run.progress?.filter(step=>step.stage===stage);
              return <dd key={run.id} data-column={run.id}>
                {steps?.length ? steps.map(step=>
                  <a key={step.source+step.asOf} href={href(lang,'tapeouts/'+run.id)+'?'+params.toString()+'#progress-'+stage}>
                    {step.asOf}
                  </a>) : run.status==='host' ? na : unknown}
              </dd>;
            })}
          </div>
        ))}
      </dl>
      </div>
      <div className="compare-explanation">
        <b>{({ zh: '统计口径', 'zh-tw': '統計方式', en: 'Counting rules', ja: '集計方法' })[lang]}</b> {lang === 'ja' ? '応募件数が分かる'+measured+'件のみを集計し、親シャトルとの重複を除いています。' : zh?(lang === 'zh-tw' ? '僅彙總有指標的 ' : '仅汇总有指标的 ')+measured+(lang === 'zh-tw' ? ' 個批次，母批次不重複計數。' : ' 个批次，母批次不重复计数。'):'Runs with submission counts: '+measured+'. Host shuttles are excluded to avoid double counting.'}
        <p>{({ zh: '阶段日期表示最迟已有证据的时间。未列阶段仍待核实，投稿不能证明已制造。', 'zh-tw': '依現有證據，最遲在所列日期已達到該階段。未列出的階段仍待查證，投稿不代表已製造。', en: 'The sources confirm that each milestone was reached by the date shown. Other stages remain unconfirmed. Submission alone does not confirm fabrication.', ja: '日付は、遅くともその日までに各段階に達していたことを示します。日付のない段階は未確認です。応募記録だけでは、製造されたかどうかは分かりません。' })[lang]}</p>
      </div>
      <div className="compare-notes">
      <dl data-size={ids.length}>
        {field('metric-evidence',({ zh: '投稿依据', 'zh-tw': '投稿依據', en: 'Submission sources', ja: '応募件数の出典' })[lang],({metric,run})=>
          metric ? metric.sources.map(cite) : run.status==='submitted'?unknown:na)}
        {field('process-notes',({ zh: '工艺依据', 'zh-tw': '製程依據', en: 'Process sources', ja: '製造プロセスの出典' })[lang],({run})=>
          run.processSource ? cite(run.processSource) : run.process ? (({ zh: '未单列工艺出处', 'zh-tw': '未單列製程出處', en: 'No separate process citation', ja: '製造プロセスを個別に確認できる出典なし' })[lang]) : run.status==='host'?na:unknown)}
        {field('window',({ zh: '征集窗口', 'zh-tw': '徵稿期間', en: 'Submission window', ja: '募集期間' })[lang],({run,window})=>run.call ? <>
          {run.call.opens} – {run.call.deadline}
          <small>{({ zh: '核对日期 ', 'zh-tw': '核對日期 ', en: 'Checked ', ja: '確認日 ' })[lang]}{run.call.asOf}</small>{cite(run.call.source)}
        </> : window.length ? window.map(e=><a key={e.id} href={href(lang,'events/'+e.id)}>
          {e.kind==='opening'?(({ zh: '开放 ', 'zh-tw': '開放 ', en: 'Opens ', ja: '受付開始 ' })[lang]):(({ zh: '截止 ', 'zh-tw': '截止 ', en: 'Deadline ', ja: '締切 ' })[lang])}{e.on} ↗
        </a>) : run.status==='host' ? na : unknown)}
        {field('stages',({ zh: '阶段与限定', 'zh-tw': '階段與限定', en: 'Milestones and caveats', ja: '進捗と確認できた範囲' })[lang],({run})=>run.progress?.map(step=>
          <div className="step" key={step.stage+step.asOf+step.source}>
            <strong>{stages[step.stage]}</strong> · {({ zh: '截至 ', 'zh-tw': '截至 ', en: 'By ', ja: '確認時点：' })[lang]}{step.asOf}
            <p>{step.note[lang]}</p>{cite(step.source)}
          </div>) ?? (run.status==='host'?na:unknown))}
        {field('sources',({ zh: '批次来源', 'zh-tw': '批次來源', en: 'Run sources', ja: 'シャトルの出典' })[lang],({run})=>run.sources.map(cite))}
      </dl>
      </div>
      <Trace key={ids.join(',')} ids={ids} lang={lang}/>
    </>}
  </section>;
}
