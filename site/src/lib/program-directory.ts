import { href, languageFromTag } from './i18n';
import { updateLanguageLinks } from './language-preference';
import { labels, countText } from './program-labels';
import { facetKeys, filterRow, selectChunks, fetchChunk, pageSize, type Chunk } from './program-search';

export function setupDirectory(root:HTMLElement) {
  const lang=languageFromTag(document.documentElement.lang);
  const chunks:Chunk[]=JSON.parse(root.dataset.chunks!);
  const form=root.querySelector('form')!;
  const results=root.querySelector<HTMLElement>('[data-results]')!;
  const status=root.querySelector<HTMLElement>('[role=status]')!;
  const retry=root.querySelector<HTMLButtonElement>('[data-retry-program]')!;
  const pager=root.querySelector('nav')!;
  const [prev,next]=pager.querySelectorAll('button');
  const control=(key:string)=>form.elements.namedItem(key) as HTMLInputElement|HTMLSelectElement;
  const keys=['q',...facetKeys,'topic'];
  let generation=0;
  let page=1;

  async function draw() {
    const token=++generation;
    const params=new URLSearchParams();
    for(const key of keys) {
      const value=control(key).value.trim();
      if(value) params.set(key,value);
    }
    retry.hidden=true;
    status.textContent=labels.loading[lang];
    const batches=await Promise.allSettled(selectChunks(chunks,params).map(fetchChunk));
    if (token!==generation) return;
    const partial=batches.some(b=>b.status==='rejected');
    const matches=batches.flatMap(b=>b.status==='fulfilled'?b.value:[]).flatMap(row=>{
      const reasons=filterRow(row,params,lang);
      return reasons?[{row,reasons}]:[];
    }).sort((a,b)=>b.row.on.localeCompare(a.row.on)||a.row.time.localeCompare(b.row.time)||a.row.id.localeCompare(b.row.id));
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));
    page=Math.min(pages,Math.max(1,page));
    if (page>1) params.set('page',String(page));
    const current=new URL(location.href);
    current.search=params.toString();
    history.replaceState(history.state,'',current);
    updateLanguageLinks(current.search,current.hash);
    status.textContent=(matches.length||partial?countText(matches.length,lang):labels.noHits[lang])+
      (partial?' · '+labels.failed[lang]:'');
    retry.hidden=!partial;
    const links=matches.slice((page-1)*pageSize,page*pageSize).map(({row,reasons})=>{
      const a=document.createElement('a');
      a.className='program-out';
      a.href=href(lang,'details/'+row.id);
      const block=document.createElement('span');
      const info=document.createElement('small');
      info.textContent=row.kind+' · '+row.caption;
      block.append(info,row.title);
      if(reasons.length) {
        const why=document.createElement('small');
        why.textContent=labels.matched[lang]+' · '+reasons.join(' / ');
        block.append(why);
      }
      a.append(block,'↗');
      return a;
    });
    results.replaceChildren(...links);
    pager.hidden=pages<=1;
    prev.disabled=page===1;
    next.disabled=page===pages;
    pager.querySelector('span')!.textContent=page+' / '+pages;
  }
  function restore() {
    const params=new URLSearchParams(location.search);
    for(const key of keys) {
      const input=control(key);
      const value=params.get(key)??'';
      if(input instanceof HTMLSelectElement && value && ![...input.options].some(o=>o.value===value))
        input.add(new Option(value,value));
      input.value=value;
    }
    page=Number(params.get('page'));
    if (!Number.isSafeInteger(page)||page<1) page=1;
    void draw();
  }
  form.addEventListener('submit',event=>{event.preventDefault();void draw();});
  form.addEventListener('input',event=>{
    if(event instanceof InputEvent && event.isComposing) return;
    page=1; void draw();
  });
  form.addEventListener('compositionend',()=>{page=1;void draw();});
  form.addEventListener('reset',event=>{
    // The native reset runs after the event, even after a microtask checkpoint.
    event.preventDefault();
    for(const key of keys) control(key).value='';
    page=1;
    void draw();
  });
  retry.onclick=()=>void draw();
  for(const [button,amount] of [[prev,-1],[next,1]] as const) button.onclick=async()=>{
    page+=amount;
    await draw();
    results.querySelector('a')?.focus();
  };
  window.addEventListener('popstate',restore);
  window.addEventListener('pageshow',e=>{if(e.persisted)restore();});
  restore();
}
