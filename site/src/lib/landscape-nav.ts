import {projectFilters,retainProjectFilters} from './project-facts';
import { updateLanguageLinks } from './language-preference';
import { bindFunctions,roleParams } from './functions';
import { retainSelection } from './selections';
import { comparisonAnchor, retainProjectComparison } from './project-comparison';
import type { Language } from '../../../schemas/archive';
import { href, nav } from './i18n';
import { inLandscape, type LandscapeMeta } from './landscape';

export function landscapeParams(input: URLSearchParams) {
  const query = new URLSearchParams();
  for (const key of ['topic','pdk','stage','linked','q','layout']) {
    const value = input.get(key)?.trim();
    if (value && (key === 'q' || /^[a-z0-9-]+$/.test(value))) query.set(key,value.slice(0,120));
  }
  retainProjectFilters(input,query);
  if (input.has('pdk') && (!query.has('pdk') || input.getAll('pdk').length !== 1)) query.set('pdk','invalid');
  if (input.has('role')) query.set('role',roleParams(input));
  retainSelection(query, 'uses', input);
  retainProjectComparison(query, input);
  return query;
}

export function landscapeLinks(lang: Language) {
  const page = document.querySelector<HTMLElement>('.landscape');
  const current = new URL(location.href);
  const returning = current.searchParams.get('from') === 'landscape' && document.querySelector('.detail');
  if (!page && !returning) return false;
  const selected = landscapeParams(current.searchParams);
  const anchor = current.searchParams.get('at');
  if (returning) {
    const back = returning.querySelector<HTMLAnchorElement>('.crumb')!;
    const target = new URL(href(lang, 'landscape'), location.href);
    target.search = selected.toString();
    if (anchor && /^[a-z0-9-]+$/.test(anchor)) {
      target.hash = anchor === comparisonAnchor ? comparisonAnchor : 'project-' + anchor;
      selected.set('at',anchor);
    }
    selected.set('from','landscape');
    back.href = target.href;
    back.querySelector('span')!.textContent = (({ zh: '返回', 'zh-tw': '返回', en: 'Back to ', ja: '戻る' })[lang]) + nav.landscape[lang];
  }
  if (page) {
    const query = new URLSearchParams(selected);
    query.set('from','landscape');
    for (const link of page.querySelectorAll<HTMLAnchorElement>('#technical-links a[data-context]')) {
      const target = new URL(link.href);
      target.search = query.toString();
      link.href = target.href;
    }
  }
  updateLanguageLinks(selected.toString(), current.hash);
  return true;
}

export function setupLandscape(form: HTMLFormElement, lang: Language) {
  const page = form.closest<HTMLElement>('.landscape')!;
  bindFunctions(form);
  let invalid=false;
  const rows = [...page.querySelectorAll<HTMLElement>('[data-land-item]')].map(node => ({
    node, meta: JSON.parse(node.dataset.landItem!) as LandscapeMeta,
  }));
  const empty = page.querySelector<HTMLElement>('.land-empty')!;
  const count = page.querySelector<HTMLElement>('[data-land-count]')!;
  const grid = page.querySelector<HTMLElement>('.land-grid')!;
  const options = [...form.querySelectorAll<HTMLInputElement>('input[name=topic]')];

  function refresh(update: boolean) {
    const fields = new URLSearchParams();
    new FormData(form).forEach((v,k) => {
      // The empty select means all kits. An explicit invalid URL stays restrictive.
      if (!['pdk',...projectFilters].includes(k) || v) fields.append(k,String(v));
    });
    if (invalid) fields.set('role','invalid');
    const params = landscapeParams(fields);
    retainSelection(params,'uses');
    retainProjectComparison(params, new URLSearchParams(location.search));
    grid.dataset.layout = params.get('layout') ?? 'cards';
    let total = 0;
    for (const {node,meta} of rows) {
      node.hidden = !inLandscape(meta, params);
      if (node.hidden) continue;
      total++;
      const query = new URLSearchParams(params);
      query.set('from','landscape');
      query.set('at',node.dataset.projectId!);
      for (const a of node.querySelectorAll<HTMLAnchorElement>('a[data-land-link]')) {
        const target = new URL(a.href);
        target.search = query.toString();
        a.href = target.href;
      }
    }
    const context = new URLSearchParams(params);
    context.delete('topic');
    const matching = rows.filter(({meta}) => inLandscape(meta,context));
    for (const option of options) {
      option.parentElement!.querySelector('small')!.textContent = String(
        matching.filter(({meta}) => !option.value || meta.topics.includes(option.value)).length);
    }
    count.textContent = lang === 'ja' ? total+'件のプロジェクト' : lang !== 'en' ? total + (lang === 'zh-tw' ? ' 個專案' : ' 个项目') : total + (total === 1 ? ' project' : ' projects');
    empty.hidden = !!total;
    grid.hidden = !total;
    if (update) {
      const url = new URL(location.href);
      url.search = params.toString();
      url.hash = '';
      history.replaceState(null,'',url);
      window.dispatchEvent(new Event('archivechange'));
    }
  }
  function restore() {
    const query = landscapeParams(new URLSearchParams(location.search));
    invalid=query.get('role')==='invalid';
    const kits=form.querySelector<HTMLSelectElement>('[name=pdk]')!;
    const pdk=query.get('pdk');
    if(pdk && ![...kits.options].some(option=>option.value===pdk))
      kits.add(new Option(lang === 'ja' ? '利用できない PDK' : lang!=='en'?(lang === 'zh-tw' ? '不可用的製程套件' : '不可用的工艺套件'):'Unavailable PDK',pdk));
    for (const field of form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select')) {
      const value = query.get(field.name) ?? '';
      if(field instanceof HTMLSelectElement && value && projectFilters.some(k=>field.name===k) &&
        ![...field.options].some(o=>o.value===value))
        field.add(new Option(({ zh: '不可用', 'zh-tw': '不可用', en: 'Unavailable', ja: '利用不可' })[lang],value));
      if (field instanceof HTMLInputElement && field.type !== 'search') field.checked = field.name==='role'?value.split(',').includes(field.value):field.value === value;
      else {
        field.value = value;
        if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.selectedIndex = 0;
      }
    }
    for (const name of ['topic','layout']) {
      if (!form.querySelector('input[name='+name+']:checked'))
        form.querySelector<HTMLInputElement>('input[name='+name+']')!.checked = true;
    }
    const choice = form.querySelector<HTMLElement>('.land-topics input:checked')?.parentElement;
    const rail = form.querySelector<HTMLElement>('.land-topics');
    if (rail && choice && rail.scrollWidth > rail.clientWidth)
      rail.scrollLeft += choice.getBoundingClientRect().left - rail.getBoundingClientRect().left - 5;
    refresh(false);
    const mark = location.hash.slice(1);
    if (mark.startsWith('project-')) requestAnimationFrame(() => document.getElementById(mark)?.focus());
  }
  form.addEventListener('input',e=>{
    if (e.target instanceof HTMLInputElement && e.target.name==='role') invalid=false;
    refresh(true);
  });
  form.addEventListener('submit',e=>{e.preventDefault();refresh(true)});
  form.addEventListener('reset',()=>{
    invalid=false;
    const layout = form.querySelector<HTMLInputElement>('input[name=layout]:checked');
    window.setTimeout(()=>{ if (layout) layout.checked = true;
      form.querySelector<HTMLElement>('.land-topics')!.scrollLeft = 0;
      refresh(true); },0);
  });
  empty.querySelector('button')!.onclick = () => {
    form.reset();
    form.querySelector<HTMLInputElement>('input[type=search]')?.focus();
  };
  window.addEventListener('archivechange',()=>refresh(false));
  window.addEventListener('pageshow',restore);
  window.addEventListener('popstate',restore);
  restore();
}
