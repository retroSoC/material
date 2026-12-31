import type {DesignLink} from '../../../schemas/archive';
import {matchesDesignClaim} from './design-records';
import {runParams} from './run-filters';
import {selection} from './selections';
import {designAnchor,designKey,designParams} from './design-params';

export function setupDesignComparison(panel:HTMLDetailsElement) {
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!;
  const controls=[...panel.querySelectorAll<HTMLSelectElement>('select')];
  const options=[...panel.querySelectorAll<HTMLElement>('[data-design-choice]')].map(node=>({
    node, id:node.dataset.designChoice!, input:node.querySelector('input')!,
    claims:[...node.querySelectorAll<HTMLElement>('[data-dc-stage]')],
  }));
  const templates=new Map([...panel.querySelectorAll<HTMLTemplateElement>('template[data-design-template]')]
    .map(node=>[node.dataset.designTemplate!,node.content]));
  const available=new Set(templates.keys());
  const picks=get('[data-design-picks]');
  const matrix=get('[data-design-matrix]');
  const fields=[...matrix.querySelectorAll<HTMLElement>('[data-instance-field]')];
  const status=get('[data-design-invalid]');
  const share=get<HTMLButtonElement>('[data-share-designs]');
  const reset=get<HTMLButtonElement>('[data-reset-designs]');
  const clear=get<HTMLButtonElement>('[data-clear-designs]');
  const summary=get('summary');
  const current=()=>runParams(new URLSearchParams(location.search));
  const read=(params:URLSearchParams)=>selection(params,designKey,available,3);
  const anchor='#'+designAnchor;
  let last='';
  function sync(){
    const params=current();
    const signature=JSON.stringify([params.toString(),location.hash]);
    if(signature===last)return;
    last=signature;
    const {ids,duplicate,excess,unavailable}=read(params);
    const malformed=duplicate||excess||unavailable||params.getAll(designKey).length>1;
    const revision=params.get('designRevision');
    const invalidRevision=revision!==null && (params.getAll('designRevision').length!==1 ||
      !/^[0-9a-f]{40}$/.test(revision)||!options.some(o=>o.node.dataset.revision===revision));
    const rev=get('[data-revision-filter]');
    rev.hidden=!revision||invalidRevision;
    rev.querySelector('code')!.textContent=rev.hidden?'':revision;
    let badFilters=invalidRevision;
    for(const control of controls){
      const values=params.getAll(control.name);
      control.value=values[0]??'';
      if(values.length && (values.length>1 || !control.value)){
        control.value='';
        badFilters=true;
      }
    }
    const filter={stage:params.get('designStage')??undefined,role:params.get('designRole')??undefined};
    const project=params.get('designProject'),run=params.get('designRun');
    const matches=new Map<string,Set<string>>();
    for(const {node,id,input,claims} of options){
      const events=new Set<string>();
      for(const claim of claims){
        claim.hidden=!matchesDesignClaim({stage:claim.dataset.dcStage as DesignLink['stage'],role:claim.dataset.dcRole as DesignLink['role']},filter);
        if(!claim.hidden)events.add(claim.dataset.observation!);
      }
      const visible=!badFilters && (!project||project===node.dataset.project) &&
        (!run||run===node.dataset.run) && (!revision||revision===node.dataset.revision) && events.size>0;
      node.hidden=!visible;
      if(visible)matches.set(id,events);
      input.checked=ids.includes(id);
      input.disabled=malformed||(!input.checked&&ids.length===3);
    }
    const invalid=malformed||badFilters;
    const mismatch=!invalid && ids.some(id=>!matches.has(id));
    status.hidden=!invalid;
    get('[data-design-mismatch]').hidden=!mismatch;
    get('[data-design-empty]').hidden=invalid||matches.size!==0;
    get('[data-design-count]').textContent=String(matches.size);
    get('[data-design-selected]').textContent=String(ids.length);
    clear.hidden=!params.has(designKey);
    reset.disabled=![...designParams].some(name=>name!==designKey&&params.has(name));
    share.hidden=share.disabled=invalid||mismatch;
    picks.replaceChildren();
    matrix.hidden=invalid||mismatch||ids.length<2;
    matrix.dataset.size=String(ids.length);
    for(const field of fields)field.querySelectorAll('dd').forEach(el=>el.remove());
    for(const id of ids){
      const content=templates.get(id)!;
      const remove=content.querySelector('button')!.cloneNode(true) as HTMLButtonElement;
      remove.disabled=malformed;
      if(!matches.has(id))remove.dataset.mismatch='';
      picks.append(remove);
      if(matrix.hidden)continue;
      for(const field of fields){
        const dd=document.createElement('dd');
        dd.dataset.designColumn=id;
        const caption=document.createElement('span');
        caption.textContent=remove.textContent!.replace(/ ×$/,'');
        const cell=content.querySelector('[data-cell="'+field.dataset.instanceField+'"]')!.cloneNode(true) as HTMLElement;
        for(const claim of cell.querySelectorAll<HTMLElement>('[data-dc-event]')){
          if(!matches.get(id)!.has(claim.dataset.dcEvent!))claim.remove();
        }
        dd.append(caption,cell);
        field.append(dd);
      }
    }
    const context=new URLSearchParams(params);
    if(!invalid&&!mismatch)context.set('from','designs');
    for(const link of panel.querySelectorAll<HTMLAnchorElement>('a[data-design-context]')){
      const url=new URL(link.href);
      url.search=invalid||mismatch?'':context.toString();
      link.href=url.href;
    }
    if(location.hash===anchor||designParams.some(key=>params.has(key)))panel.open=true;
  }

  function edit(params:URLSearchParams){
    const url=new URL(location.href);
    url.search=params.toString();
    url.hash=anchor;
    history.pushState(null,'',url);
    window.dispatchEvent(new Event('archivechange'));
  }
  function select(ids:string[]){
    const params=current();
    if(ids.length)params.set(designKey,ids.join(','));
    else params.delete(designKey);
    edit(params);
  }
  for(const {input,id} of options)input.onchange=()=>{
    const {ids}=read(current());
    select(input.checked?[...ids,id]:ids.filter(i=>i!==id));
    if(!matrix.hidden){
      matrix.focus({preventScroll:true});
      matrix.scrollIntoView({block:'start'});
    }else input.scrollIntoView({block:'nearest'});
  };
  picks.onclick=event=>{
    const id=(event.target as Element).closest('button')?.dataset.removeDesign;
    if(!id)return;
    select(read(current()).ids.filter(i=>i!==id));
    (picks.querySelector('button')??summary).focus();
  };
  clear.onclick=()=>{select([]);summary.focus()};
  reset.onclick=()=>{
    const params=current();
    for(const name of designParams)if(name!==designKey)params.delete(name);
    edit(params);
    controls[0].focus();
  };
  for(const control of controls)control.onchange=()=>{
    const params=current();
    if(control.value)params.set(control.name,control.value);
    else params.delete(control.name);
    edit(params);
  };
  for(const event of ['pageshow','popstate','archivechange','hashchange'])window.addEventListener(event,sync);
  sync();
  if(location.hash===anchor){
    // Fragment navigation can clear focus after the first paint. Wait for the
    // initial page show, then leave any reader-selected control alone.
    const restore=()=>requestAnimationFrame(()=>{
      if(location.hash!==anchor || !panel.open || document.activeElement!==document.body)return;
      summary.focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    });
    if(document.readyState==='complete')restore();
    else window.addEventListener('pageshow',restore,{once:true});
  }
}
