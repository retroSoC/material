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
  const unknown = zh?'未知':'Unknown';
  const na = lang === 'zh-tw' ? '不適用' : lang === 'zh' ? '不适用' : 'N/A';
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
      <h2><span>{lang === 'zh-tw' ? '批次比較' : lang === 'zh' ? '批次对比' : 'Compare runs'}</span> <small>{ids.length} / 3</small></h2>
      <select ref={chooser} aria-label={lang === 'zh-tw' ? '新增批次' : lang === 'zh' ? '添加批次' : 'Add a run'} value="" disabled={ids.length===3}
        onChange={e=>update([...ids,e.target.value])}>
        <option value="" disabled>{ids.length===3 ? (lang === 'zh-tw' ? '已選滿' : lang === 'zh' ? '已选满' : 'Selection full') :
          (lang === 'zh-tw' ? '新增批次（可選 2–3 個）' : lang === 'zh' ? '添加批次（可选 2–3 个）' : 'Add a run (choose 2–3)')}</option>
        {rows.map(({run})=><option key={run.id} value={run.id} disabled={ids.includes(run.id)}>{run.name}</option>)}
      </select>
      {selected.map(({run})=><button key={run.id} type="button" aria-label={(zh?'移除 ':'Remove ')+run.name}
        onClick={()=>update(ids.filter(id=>id!==run.id))}>{run.name} ×</button>)}
      {params.has('compare') && <button type="button" onClick={()=>update([])}>{lang === 'zh-tw' ? '清除' : lang === 'zh' ? '清空' : 'Clear'}</button>}
      <button type="button" data-share="" hidden={ids.length<2}><span aria-live="polite">{lang === 'zh-tw' ? '複製比較連結' : lang === 'zh' ? '复制对比链接' : 'Copy comparison link'}</span></button>
    </div>
    <div role="status">
      {duplicate && <p>{lang === 'zh-tw' ? '重複批次只計一次。' : lang === 'zh' ? '重复批次只计一次。' : 'Duplicate runs count once.'}</p>}
      {unavailable && <p>{lang === 'zh-tw' ? '已跳過無效或本版不再收錄的批次。' : lang === 'zh' ? '已跳过无效或本版不再收录的批次。' : 'We skipped runs that are invalid or unavailable in this edition.'}</p>}
      {excess && <p>{lang === 'zh-tw' ? '僅顯示前 3 個有效批次。' : lang === 'zh' ? '仅显示前 3 个有效批次。' : 'Only the first three eligible runs appear here.'}</p>}
      {ids.length===1 && <p>{lang === 'zh-tw' ? '再選一個批次即可比較。' : lang === 'zh' ? '再选一个批次即可对比。' : 'Select another run to compare.'}</p>}
      {ids.length>=2 && <p className="compare-total">{lang === 'zh-tw' ? '投稿合計' : lang === 'zh' ? '投稿合计' : 'Total submissions'} <strong>{submissions ?? unknown}</strong></p>}
    </div>
    {ids.length>=2 && <>
      <div className="compare-summary" role="region" aria-label={lang === 'zh-tw' ? '批次比較表' : lang === 'zh' ? '批次对比表' : 'Run comparison table'}>
      <dl data-size={ids.length}>
        {field('name',zh?'批次':'Run',({run})=>
          <a href={href(lang,'tapeouts/'+run.id)+'?'+params.toString()}>{run.name} ↗</a>)}
        {field('submissions',lang === 'zh-tw' ? '投稿專案' : lang === 'zh' ? '投稿项目' : 'Submissions',({metric,run})=>metric ?
          <><strong>{metric.value}</strong><span className="compare-meter" aria-hidden="true">
            <i style={{width: (100 * metric.value / peak) + '%'}}/></span></> : run.status==='submitted'?unknown:na)}
        {field('status',lang === 'zh-tw' ? '狀態' : lang === 'zh' ? '状态' : 'Status',({run})=>{
          const state=displayState(run.status,run.call?.opens??'',run.call?.deadline??'',today);
          return <span className="run-state" data-state={state}>{runLabels[state][lang]}</span>;
        })}
        {field('host',zh?'母批次':'Host',({run,host})=>host ?? (run.status==='host'?na:unknown))}
        {field('process',lang === 'zh-tw' ? '製程' : lang === 'zh' ? '工艺' : 'Process',row=><>
          {processLabel(row,lang)}
          {row.run.processSource && cite(row.run.processSource)}
        </>)}
        {(['submitted','fabricated','returned','tested','shipped'] as const).map(stage=>(
          <div className="compare-field" data-field={'by-'+stage} key={stage}>
            <dt>{stages[stage]}<span className="cutoff">{lang === 'zh-tw' ? '依據日期' : lang === 'zh' ? '依据日期' : ' · Evidence by'}</span></dt>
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
        <b>{lang === 'zh-tw' ? '統計方式' : lang === 'zh' ? '统计口径' : 'Counting rules'}</b> {zh?(lang === 'zh-tw' ? '僅彙總有指標的 ' : '仅汇总有指标的 ')+measured+(lang === 'zh-tw' ? ' 個批次，母批次不重複計數。' : ' 个批次，母批次不重复计数。'):'Runs with submission counts: '+measured+'. Host shuttles are excluded to avoid double counting.'}
        <p>{lang === 'zh-tw' ? '依現有證據，最遲在所列日期已達到該階段。未列出的階段仍待查證，投稿不代表已製造。' : lang === 'zh' ? '阶段日期表示最迟已有证据的时间。未列阶段仍待核实，投稿不能证明已制造。' : 'The sources confirm that each milestone was reached by the date shown. Other stages remain unconfirmed. Submission alone does not confirm fabrication.'}</p>
      </div>
      <div className="compare-notes">
      <dl data-size={ids.length}>
        {field('metric-evidence',lang === 'zh-tw' ? '投稿依據' : lang === 'zh' ? '投稿依据' : 'Submission sources',({metric,run})=>
          metric ? metric.sources.map(cite) : run.status==='submitted'?unknown:na)}
        {field('process-notes',lang === 'zh-tw' ? '製程依據' : lang === 'zh' ? '工艺依据' : 'Process sources',({run})=>
          run.processSource ? cite(run.processSource) : run.process ? (lang === 'zh-tw' ? '未單列製程出處' : lang === 'zh' ? '未单列工艺出处' : 'No separate process citation') : run.status==='host'?na:unknown)}
        {field('window',lang === 'zh-tw' ? '徵稿期間' : lang === 'zh' ? '征集窗口' : 'Submission window',({run,window})=>run.call ? <>
          {run.call.opens} – {run.call.deadline}
          <small>{lang === 'zh-tw' ? '核對日期 ' : lang === 'zh' ? '核对日期 ' : 'Checked '}{run.call.asOf}</small>{cite(run.call.source)}
        </> : window.length ? window.map(e=><a key={e.id} href={href(lang,'events/'+e.id)}>
          {e.kind==='opening'?(lang === 'zh-tw' ? '開放 ' : lang === 'zh' ? '开放 ' : 'Opens '):(zh?'截止 ':'Deadline ')}{e.on} ↗
        </a>) : run.status==='host' ? na : unknown)}
        {field('stages',lang === 'zh-tw' ? '階段與限定' : lang === 'zh' ? '阶段与限定' : 'Milestones and caveats',({run})=>run.progress?.map(step=>
          <div className="step" key={step.stage+step.asOf+step.source}>
            <strong>{stages[step.stage]}</strong> · {zh?'截至 ':'By '}{step.asOf}
            <p>{step.note[lang]}</p>{cite(step.source)}
          </div>) ?? (run.status==='host'?na:unknown))}
        {field('sources',lang === 'zh-tw' ? '批次來源' : lang === 'zh' ? '批次来源' : 'Run sources',({run})=>run.sources.map(cite))}
      </dl>
      </div>
      <Trace key={ids.join(',')} ids={ids} lang={lang}/>
    </>}
  </section>;
}
