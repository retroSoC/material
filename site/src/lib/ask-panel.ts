import type { Language } from '../../../schemas/archive';
import type { Answer, createSession } from './knowledge/session';
import { base } from './i18n';

const statuses = {
  answered: {zh:'有据可查',en:'Documented'},
  qualified: {zh:'结论有限定',en:'Qualified answer'},
  corrected: {zh:'前提有误',en:'Corrected premise'},
  insufficient: {zh:'证据不足',en:'Insufficient evidence'},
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
  const zh=lang==='zh';
  const fragment=document.createDocumentFragment();
  if (result.note) fragment.append(element('div',result.note,'answer-note'));
  if ('comparison' in result && result.comparison) {
    const {from,counts,path,truncated}=result.comparison;
    const changes=element('div','', 'answer-note');
    const labels=zh?['新增','修改','移除','引用更新']:['Added','Modified','Removed','References changed'];
    changes.append(link(base+'/'+path,'v'+from+' → v'+result.revision),
      element('div',['added','modified','removed','invalidated'].map((k,i)=>labels[i]+' '+counts[k]).join(' · ')));
    if (truncated) changes.append(element('div',zh?'仅展示部分变更。':'Showing a subset of the changes.'));
    fragment.append(changes);
  }
  if ('coverage' in result && result.coverage) {
    const {known,total,scope,path}=result.coverage;
    const note=element('div',scope+' ','answer-note');
    note.append(link(base+'/'+path,known+' / '+total));
    fragment.append(note);
  }
  for (const option of result.claims[0]?.links ?? []) {
    const label=option.kind==='preview' ? (zh?'预览关注 · ':'Preview subscription · ')+option.label : option.label;
    const action=link(option.path,label);
    action.className='answer-option';
    action.dataset.action=option.kind;
    fragment.append(action);
    if (option.kind==='selection' && result.selection?.key==='uses') {
      const target=base+'/'+lang+'/resources/?uses='+result.selection.ids.join(',')+'#following';
      const follow=link(target,zh?'预览关注此技术交集':'Preview this intersection');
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
    const copy=element('button',zh?'复制条目链接':'Copy record link');
    copy.type='button';
    copy.onclick=async()=>{
      const url=new URL(claim.path,location.origin).href;
      try {
        await navigator.clipboard.writeText(url);
        copy.textContent=zh?'已复制':'Copied';
      } catch {
        window.prompt(zh?'复制条目链接':'Copy record link',url);
      }
    };
    header.append(title,copy);
    // Event answers often already contain the linked title.
    const fact=claim.date ? claim.text.replace(claim.date+' · '+claim.name+' · ','') : claim.text;
    article.append(header,element('div',fact,'answer-fact'));
    if (claim.date && !fact.startsWith(claim.date)) {
      article.append(element('div',(claim.group==='news'?(zh?'报道日期 · ':'Reported · '):
        (zh?'事件日期 · ':'Event date · '))+claim.date,'answer-date'));
    }
    const refs=element('div','','answer-refs');
    for (const ref of claim.evidence) {
      const row=element('div','','answer-ref');
      row.dataset.evidence=ref.id;
      const name=link(ref.url,ref.title);
      const stamp=ref.published ? (zh?'原文发布 · ':'Published · ')+ref.published :
        (zh?'原文日期未知':'Publication date unknown');
      row.append(element('b',ref.grade),name,element('span',ref.author+' · '+stamp));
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
  const lang=document.documentElement.lang as Language;
  const zh=lang==='zh';
  const input=view.querySelector<HTMLTextAreaElement>('#ask-query')!;
  const scroll=view.querySelector<HTMLElement>('.ask-scroll')!;
  const feedback=view.querySelector<HTMLElement>('.ask-feedback')!;
  const result=view.querySelector<HTMLElement>('#ask-result')!;
  const body=view.querySelector<HTMLElement>('#answer-body')!;
  const status=view.querySelector<HTMLElement>('#answer-status')!;
  const version=view.querySelector<HTMLElement>('#answer-version')!;
  const translate=view.querySelector<HTMLButtonElement>('#answer-language')!;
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
    feedback.textContent=zh?'无法核实当前版本。请联网刷新页面，或切回搜索。':
      'Cannot verify this edition. Reconnect and refresh, or switch to Search.';
  }
  async function submit(language=lang) {
    reset();
    const q=input.value.trim();
    if(!q){input.focus();return}
    if(!revision){
      feedback.textContent=zh?'草稿预览未签核。请在已签核的站点使用问答。':
        'Answers are available in a signed edition. This is a draft preview.';
      return;
    }
    const token=generation;
    active=true;
    answerLanguage=language;
    feedback.textContent=zh?'正在核对档案与出处…':'Checking records and sources…';
    feedback.setAttribute('aria-busy','true');
    if(examples) examples.hidden=true;
    try {
      const {createSession}=await import('./knowledge/session');
      if(token!==generation)return;
      session??=createSession(revision);
      const response=await session.ask(q,language);
      if(token!==generation || document.hidden || !panel.open)return;
      const label=statuses[response.status][language];
      result.lang=language;
      status.textContent=label;
      version.textContent='v'+revision;
      result.dataset.status=response.status;
      translate.textContent=language==='zh'?'English':'中文';
      translate.lang=language==='zh'?'en':'zh';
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
  translate.onclick=()=>void submit(answerLanguage==='zh'?'en':'zh');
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
