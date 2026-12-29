import { displayAuthor, languageFromTag, languageTags } from './i18n';
import type { Language } from '../../../schemas/archive';
import type { Answer, createSession } from './knowledge/session';
import { base } from './i18n';

const statuses = {
  answered: {zh:'有据可查', 'zh-tw':'有據可查',en:'Documented'},
  qualified: {zh:'结论有限定', 'zh-tw':'結論有限定',en:'Qualified answer'},
  corrected: {zh:'前提有误', 'zh-tw':'前提有誤',en:'Corrected premise'},
  insufficient: {zh:'证据不足', 'zh-tw':'證據不足',en:'Insufficient evidence'},
};

function element<K extends keyof HTMLElementTagNameMap>(tag:K, text:string, className='') {
  const node=document.createElement(tag);
  node.className=className;
  node.textContent=text;
  return node;
}
function link(url:string,label:string) {
  const a=element('a',label+' ↗');
  a.href=url;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}
function render(result:Answer, lang:Language) {
  const zh=lang !== 'en';
  const fragment=document.createDocumentFragment();
  if (result.note) fragment.append(element('div',result.note,'answer-note'));
  if ('comparison' in result && result.comparison) {
    const {from,counts,path,truncated}=result.comparison;
    const changes=element('div','', 'answer-note');
    const labels=zh?['新增','修改','移除','引用更新']:['Added','Modified','Removed','References changed'];
    changes.append(link(base+'/'+path,'v'+from+' → v'+result.revision),
      element('div',['added','modified','removed','invalidated'].map((k,i)=>labels[i]+' '+counts[k]).join(' · ')));
    if (truncated) changes.append(element('div',lang === 'zh-tw' ? '僅展示部分變更。' : lang === 'zh' ? '仅展示部分变更。' : 'Showing a subset of the changes.'));
    fragment.append(changes);
  }
  if ('coverage' in result && result.coverage) {
    const {known,total,scope,path}=result.coverage;
    const note=element('div',scope+' ','answer-note');
    note.append(link(base+'/'+path,known+' / '+total));
    fragment.append(note);
  }
  for (const option of result.claims[0]?.links ?? []) {
    const label=option.kind==='preview' ? (lang === 'zh-tw' ? '預覽追蹤 · ' : lang === 'zh' ? '预览关注 · ' : 'Preview subscription · ')+option.label : option.label;
    const action=link(option.path,label);
    action.className='answer-option';
    action.dataset.action=option.kind;
    fragment.append(action);
    if (option.kind==='selection' && result.selection?.key==='uses') {
      const target=base+'/'+lang+'/resources/?uses='+result.selection.ids.join(',')+'#following';
      const follow=link(target,lang === 'zh-tw' ? '預覽追蹤此技術交集' : lang === 'zh' ? '预览关注此技术交集' : 'Preview this combination');
      follow.className='answer-option';
      follow.dataset.action='intersection';
      fragment.append(follow);
    }
  }
  for (const claim of result.claims) {
    const article=element('article','','answer-claim');
    article.dataset.claim=claim.id;
    const title=link(claim.path,claim.name);
    title.title=claim.id;
    title.className='answer-target';
    const header=element('div','','answer-targets');
    const copy=element('button',lang === 'zh-tw' ? '複製條目連結' : lang === 'zh' ? '复制条目链接' : 'Copy record link');
    copy.type='button';
    copy.onclick=async()=>{
      const url=new URL(claim.path,location.origin).href;
      try {
        await navigator.clipboard.writeText(url);
        copy.textContent=lang === 'zh-tw' ? '已複製' : lang === 'zh' ? '已复制' : 'Copied';
      } catch {
        window.prompt(lang === 'zh-tw' ? '複製條目連結' : lang === 'zh' ? '复制条目链接' : 'Copy record link',url);
      }
    };
    header.append(title,copy);
    // Event answers often already contain the linked title.
    const fact=claim.date ? claim.text.replace(claim.date+' · '+claim.name+' · ','') : claim.text;
    article.append(header,element('div',fact,'answer-fact'));
    if (claim.date && !fact.startsWith(claim.date)) {
      article.append(element('div',(claim.group==='news'?(lang === 'zh-tw' ? '報導日期 · ' : lang === 'zh' ? '报道日期 · ' : 'Reported · '):
        (zh?'事件日期 · ':'Event date · '))+claim.date,'answer-date'));
    }
    const refs=element('div','','answer-refs');
    for (const ref of claim.evidence) {
      const row=element('div','','answer-ref');
      row.dataset.evidence=ref.id;
      const name=link(ref.url,ref.title);
      const stamp=ref.published ? (lang === 'zh-tw' ? '原文發布 · ' : lang === 'zh' ? '原文发布 · ' : 'Published · ')+ref.published :
        (zh?'原文日期未知':'Publication date unknown');
      row.append(element('b',ref.grade),name,element('span',displayAuthor(ref.author, lang)+' · '+stamp));
      refs.append(row);
    }
    article.append(refs);
    fragment.append(article);
  }
  return fragment;
}

export function setupAsk(panel:HTMLDialogElement) {
  const view=panel.querySelector<HTMLElement>('#ask-view')!;
  const revision=Number(view.dataset.queryRevision);
  const lang=languageFromTag(document.documentElement.lang);
  const input=view.querySelector<HTMLTextAreaElement>('#ask-query')!;
  const scroll=view.querySelector<HTMLElement>('.ask-scroll')!;
  const feedback=view.querySelector<HTMLElement>('.ask-feedback')!;
  const result=view.querySelector<HTMLElement>('#ask-result')!;
  const body=view.querySelector<HTMLElement>('#answer-body')!;
  const status=view.querySelector<HTMLElement>('#answer-status')!;
  const version=view.querySelector<HTMLElement>('#answer-version')!;
  const translate=view.querySelector<HTMLSelectElement>('#answer-language')!;
  const examples=view.querySelector<HTMLElement>('.ask-samples');
  let session:ReturnType<typeof createSession>|undefined;
  let generation=0;
  let answerLanguage=lang;
  let active=false;
  function reset() {
    ++generation;
    active=false;
    feedback.textContent='';
    feedback.removeAttribute('aria-busy');
    result.hidden=true;
    body.replaceChildren();
    if(examples) examples.hidden=false;
    scroll.scrollTop=0;
  }
  function unavailable() {
    reset();
    session?.clear();
    feedback.textContent=lang === 'zh-tw' ? '無法確認目前版本。請連上網路後重新整理頁面，或切回搜尋。' : lang === 'zh' ? '无法核实当前版本。请联网刷新页面，或切回搜索。' : 'Cannot verify this edition. Reconnect and refresh, or switch to Search.';
  }
  async function submit(language=lang) {
    reset();
    const q=input.value.trim();
    if(!q){input.focus();return}
    if(!revision){
      feedback.textContent=lang === 'zh-tw' ? '草稿預覽未簽核。請在已簽核的網站使用問答。' : lang === 'zh' ? '草稿预览未签核。请在已签核的站点使用问答。' : 'Ask a question on the published site. Answers are unavailable in this draft preview.';
      return;
    }
    const token=generation;
    active=true;
    answerLanguage=language;
    feedback.textContent=lang === 'zh-tw' ? '正在核對檔案與出處…' : lang === 'zh' ? '正在核对档案与出处…' : 'Checking records and sources…';
    feedback.setAttribute('aria-busy','true');
    if(examples) examples.hidden=true;
    try {
      const {createSession}=await import('./knowledge/session');
      if(token!==generation)return;
      session??=createSession(revision);
      const response=await session.ask(q,language);
      if(token!==generation || document.hidden || !panel.open)return;
      const label=statuses[response.status][language];
      result.lang=languageTags[language];
      status.textContent=label;
      version.textContent='v'+revision;
      result.dataset.status=response.status;
      translate.value=language;
      body.replaceChildren(render(response,language));
      result.hidden=false;
      feedback.removeAttribute('aria-busy');
      feedback.textContent='';
      status.setAttribute('tabindex','-1');
      status.focus({preventScroll:true});
      scroll.scrollTop=0;
      if(examples) examples.hidden=response.status!=='insufficient';
    } catch {
      if(token===generation) unavailable();
    }
  }
  input.addEventListener('input',reset);
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter' && !e.shiftKey && !e.isComposing){e.preventDefault();void submit()}
  });
  view.querySelector('form')!.onsubmit=e=>{e.preventDefault();void submit()};
  for(const button of view.querySelectorAll<HTMLButtonElement>('[data-example]')){
    button.onclick=()=>{input.value=button.dataset.example!;void submit()};
  }
  translate.onchange=()=>void submit(languageFromTag(translate.value));
  // An old page must not keep a withdrawn answer visible after bfcache,
  // a background tab or a connectivity change.
  function suspend(){
    if(active){
      reset();
      active=true;
    }
    session?.clear();
  }
  function resume(){
    if(active && panel.open && !view.hidden && !document.hidden) void submit(answerLanguage);
  }
  window.addEventListener('offline',()=>{if(active) unavailable();else session?.clear()});
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',e=>{if(e.persisted) resume()});
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
  function show(asking:boolean){
    view.hidden=!asking;
    if(asking) input.focus();
    else {
      reset();
      input.value='';
      session?.clear();
    }
  }
  return {show};
}
