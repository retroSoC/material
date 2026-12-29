import { displayAuthor, languageFromTag } from './i18n';
import type { Trail } from './trace';

const lang=languageFromTag(document.documentElement.lang);
const requests=new Map<HTMLDetailsElement,AbortController>();
const text=(tag:string,value:string)=>{
  const node=document.createElement(tag);
  node.textContent=value;
  return node;
};

function render(t:Trail) {
  const content=document.createDocumentFragment();
  const summary=text('div',t.from ? 'v'+t.from+' → v'+t.revision :
    ({ zh: '首个公开版本', 'zh-tw': '首個公開版本', en: 'Initial public edition', ja: '初回公開版' })[lang]);
  summary.className='trace-window';
  if (t.from) {
    if (t.direct.length) summary.append(text('p',(({ zh: '已修改 · ', 'zh-tw': '已修改 · ', en: 'Modified · ', ja: '変更 · ' })[lang])+t.direct.join(', ')));
    if (t.added.length) summary.append(text('p',(({ zh: '新增 · ', 'zh-tw': '新增 · ', en: 'Added · ', ja: '追加 · ' })[lang])+t.added.join(', ')));
    if (t.indirect) summary.append(text('p',({ zh: '引用有更新，记录本身未修改。', 'zh-tw': '引用的資料已更新，這筆紀錄本身沒有變動。', en: 'References changed. The record itself is unchanged.', ja: '参照先が更新されました。記録自体に変更はありません。' })[lang]));
    if (!t.direct.length && !t.added.length && !t.indirect)
      summary.append(text('p',({ zh: '本次所列记录及其引用无变化。', 'zh-tw': '本次所列紀錄及其引用無變化。', en: 'No changes to the listed records or their references.', ja: 'この記録にも参照先にも変更はありません。' })[lang]));
  }
  content.append(summary,text('h3',({ zh: '记录与签核批次', 'zh-tw': '紀錄與簽核批次', en: 'Records and approval batches', ja: '記録と承認履歴' })[lang]));
  for (const r of t.rows) {
    const block=document.createElement('div');
    block.dataset.traceRecord=r.id;
    block.append(text('strong',r.label),text('small',r.id+' · '+(({ zh: '签核批次 v', 'zh-tw': '簽核批次 v', en: 'Batch v', ja: '承認版 v' })[lang])+r.batch.revision+' · '+r.batch.updatedAt.slice(0,10)));
    for (const v of r.versions) block.append(text('p',(({ zh: '技术版本或工艺 · ', 'zh-tw': '技術版本或製程 · ', en: 'Version or process · ', ja: 'バージョンまたは製造プロセス · ' })[lang])+v));
    for (const date of r.dates) block.append(text('p',(r.group==='events'?(({ zh: '事件时间 · ', 'zh-tw': '事件時間 · ', en: 'Event date · ', ja: '出来事の日付 · ' })[lang]):'')+date));
    for (const note of r.notes) block.append(text('p',note));
    block.append(text('small',(({ zh: '引用 · ', 'zh-tw': '引用 · ', en: 'References · ', ja: '参照先 · ' })[lang])+r.sources.join(', ')));
    content.append(block);
  }
  content.append(text('h3',(({ zh: '原始出处', 'zh-tw': '原始出處', en: 'Original sources', ja: '出典' })[lang])+' · '+t.sources.length));
  for (const s of t.sources) {
    const block=document.createElement('div');
    block.dataset.traceSource=s.id;
    const a=document.createElement('a');
    a.href=s.url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    a.textContent=s.grade+' · '+s.name+' ↗';
    block.append(a,text('small',s.id+' · '+displayAuthor(s.author, lang)+' · '+(({ zh: '签核批次 v', 'zh-tw': '簽核批次 v', en: 'Batch v', ja: '承認版 v' })[lang])+s.batch.revision));
    block.append(text('p',(({ zh: '原文发布 · ', 'zh-tw': '原文發布 · ', en: 'Published · ', ja: '原文の公開日 · ' })[lang])+(s.published ?? (({ zh: '日期未知', 'zh-tw': '日期未知', en: 'Unknown', ja: '日付不明' })[lang]))));
    if (s.consulted) block.append(text('p',(({ zh: '查阅 · ', 'zh-tw': '查閱 · ', en: 'Consulted · ', ja: '参照日 · ' })[lang])+s.consulted));
    if (s.lines?.length) block.append(text('small',(({ zh: '素材行号 · ', 'zh-tw': '素材行號 · ', en: 'Archive lines · ', ja: '収集資料の行番号 · ' })[lang])+s.lines.join(', ')));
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
    body.textContent=({ zh: '草稿未签核。版本变化仅在签核包中提供。', 'zh-tw': '草稿未簽核。版本變化僅在簽核包中提供。', en: 'Draft preview. Change history is available in a signed edition.', ja: 'この下書きは承認前です。変更履歴は承認済みの公開版でご確認ください。' })[lang];
    return;
  }
  const ctrl=new AbortController();
  requests.set(panel,ctrl);
  const timer=window.setTimeout(()=>ctrl.abort(),12000);
  body.textContent=({ zh: '正在核对当前版本…', 'zh-tw': '正在核對目前版本…', en: 'Checking the current edition…', ja: '公開版を確認しています…' })[lang];
  try {
    const {readTrace}=await import('./read-trace');
    const t=await readTrace(panel.dataset.trace!.split(','),lang,revision,ctrl.signal);
    if (requests.get(panel)===ctrl && panel.open) body.replaceChildren(render(t));
  } catch {
    if (requests.get(panel)===ctrl) body.textContent=({ zh: '当前版本无法核实。记录可能已撤回，请联网刷新后重试。', 'zh-tw': '目前版本無法確認。紀錄可能已撤回，請連上網路後重新整理後重試。', en: 'Cannot verify this edition. The record may have been withdrawn. Reconnect and refresh.', ja: '現在の版を確認できません。記録が取り下げられた可能性があります。インターネットに再接続してページを再読み込みしてください。' })[lang];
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
