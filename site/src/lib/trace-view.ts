import { displayAuthor, languageFromTag } from './i18n';
import type { Trail } from './trace';

const lang=languageFromTag(document.documentElement.lang);
const zh=lang !== 'en';
const requests=new Map<HTMLDetailsElement,AbortController>();
const text=(tag:string,value:string)=>{
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
};

function render(t:Trail) {
  const content=document.createDocumentFragment();
  const summary=text('div',t.from ? 'v'+t.from+' → v'+t.revision :
    lang === 'zh-tw' ? '首個公開版本' : lang === 'zh' ? '首个公开版本' : 'Initial public edition');
  summary.className='trace-window';
  if (t.from) {
    if (t.direct.length) summary.append(text('p',(zh?'已修改 · ':'Modified · ')+t.direct.join(', ')));
    if (t.added.length) summary.append(text('p',(zh?'新增 · ':'Added · ')+t.added.join(', ')));
    if (t.indirect) summary.append(text('p',lang === 'zh-tw' ? '引用的資料已更新，這筆紀錄本身沒有變動。' : lang === 'zh' ? '引用有更新，记录本身未修改。' : 'References changed. The record itself is unchanged.'));
    if (!t.direct.length && !t.added.length && !t.indirect)
      summary.append(text('p',lang === 'zh-tw' ? '本次所列紀錄及其引用無變化。' : lang === 'zh' ? '本次所列记录及其引用无变化。' : 'No changes to the listed records or their references.'));
  }
  content.append(summary,text('h3',lang === 'zh-tw' ? '紀錄與簽核批次' : lang === 'zh' ? '记录与签核批次' : 'Records and approval batches'));
  for (const r of t.rows) {
    const block=document.createElement('div');
    block.dataset.traceRecord=r.id;
    block.append(text('strong',r.label),text('small',r.id+' · '+(lang === 'zh-tw' ? '簽核批次 v' : lang === 'zh' ? '签核批次 v' : 'Batch v')+r.batch.revision+' · '+r.batch.updatedAt.slice(0,10)));
    for (const v of r.versions) block.append(text('p',(lang === 'zh-tw' ? '技術版本或製程 · ' : lang === 'zh' ? '技术版本或工艺 · ' : 'Version or process · ')+v));
    for (const date of r.dates) block.append(text('p',(r.group==='events'?(lang === 'zh-tw' ? '事件時間 · ' : lang === 'zh' ? '事件时间 · ' : 'Event date · '):'')+date));
    for (const note of r.notes) block.append(text('p',note));
    block.append(text('small',(zh?'引用 · ':'References · ')+r.sources.join(', ')));
    content.append(block);
  }
  content.append(text('h3',(lang === 'zh-tw' ? '原始出處' : lang === 'zh' ? '原始出处' : 'Original sources')+' · '+t.sources.length));
  for (const s of t.sources) {
    const block=document.createElement('div');
    block.dataset.traceSource=s.id;
    const a=document.createElement('a');
    a.href=s.url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    a.textContent=s.grade+' · '+s.name+' ↗';
    block.append(a,text('small',s.id+' · '+displayAuthor(s.author, lang)+' · '+(lang === 'zh-tw' ? '簽核批次 v' : lang === 'zh' ? '签核批次 v' : 'Batch v')+s.batch.revision));
    block.append(text('p',(lang === 'zh-tw' ? '原文發布 · ' : lang === 'zh' ? '原文发布 · ' : 'Published · ')+(s.published ?? (zh?'日期未知':'Unknown'))));
    if (s.consulted) block.append(text('p',(lang === 'zh-tw' ? '查閱 · ' : lang === 'zh' ? '查阅 · ' : 'Consulted · ')+s.consulted));
    if (s.lines?.length) block.append(text('small',(lang === 'zh-tw' ? '素材行號 · ' : lang === 'zh' ? '素材行号 · ' : 'Archive lines · ')+s.lines.join(', ')));
    content.append(block);
  }
  return content;
}

function clear(panel:HTMLDetailsElement) {
  requests.get(panel)?.abort();
  requests.delete(panel);
  panel.querySelector('.trace-body')?.replaceChildren();
}

async function refresh(panel:HTMLDetailsElement) {
  clear(panel);
  if (!panel.open || !panel.isConnected || document.hidden) return;
  const body=panel.querySelector<HTMLElement>('.trace-body')!;
  const revision=Number(panel.dataset.revision);
  if (!revision) {
    body.textContent=lang === 'zh-tw' ? '草稿未簽核。版本變化僅在簽核包中提供。' : lang === 'zh' ? '草稿未签核。版本变化仅在签核包中提供。' : 'Draft preview. Change history is available in a signed edition.';
    return;
  }
  const ctrl=new AbortController();
  requests.set(panel,ctrl);
  const timer=window.setTimeout(()=>ctrl.abort(),12000);
  body.textContent=lang === 'zh-tw' ? '正在核對目前版本…' : lang === 'zh' ? '正在核对当前版本…' : 'Checking the current edition…';
  try {
    const {readTrace}=await import('./read-trace');
    const t=await readTrace(panel.dataset.trace!.split(','),lang,revision,ctrl.signal);
    if (requests.get(panel)===ctrl && panel.open) body.replaceChildren(render(t));
  } catch {
    if (requests.get(panel)===ctrl) body.textContent=lang === 'zh-tw' ? '目前版本無法確認。紀錄可能已撤回，請連上網路後重新整理後重試。' : lang === 'zh' ? '当前版本无法核实。记录可能已撤回，请联网刷新后重试。' : 'Cannot verify this edition. The record may have been withdrawn. Reconnect and refresh.';
  } finally {
    window.clearTimeout(timer);
    if (requests.get(panel)===ctrl) requests.delete(panel);
  }
}
document.addEventListener('toggle',event=>{
  const el=event.target;
  if (el instanceof HTMLDetailsElement && el.hasAttribute('data-trace')) void refresh(el);
},true);
function reset() {
  for (const panel of document.querySelectorAll<HTMLDetailsElement>('details[data-trace][open]'))
    clear(panel);
  for (const panel of requests.keys()) clear(panel);
}
function resume() {
  for (const panel of document.querySelectorAll<HTMLDetailsElement>('details[data-trace][open]'))
    void refresh(panel);
}
window.addEventListener('pagehide',reset);
window.addEventListener('pageshow',e=>{if(e.persisted) resume()});
document.addEventListener('visibilitychange',()=>document.hidden?reset():resume());
window.addEventListener('archivechange',()=>{
  reset();
  for(const panel of document.querySelectorAll<HTMLDetailsElement>('details[data-trace][open]')) panel.open=false;
});
