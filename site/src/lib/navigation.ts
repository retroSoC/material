import {designAnchor,designKey} from './design-params';
import { bindFunctions } from './functions';
import { setupNewsWindow } from './news-window-ui';
import { setupCoverage } from './coverage';
import { atlasLinks, setupAtlas } from './atlas-nav';
import { setupTracks } from './tracks';
import { selection } from './selections';
import { comparisonAnchor, comparisonKey, retainProjectComparison } from './project-comparison';
import { setupLandscape, landscapeLinks, landscapeParams } from './landscape-nav';
import { runParams, setupRuns } from './run-filters';
import { listParams, matches, sections, type FilterRow, type Section } from './browse';
import { href, languageFromTag, nav, resultCount } from './i18n';
import { rememberLanguage, updateLanguageLinks } from './language-preference';

const lang = languageFromTag(document.documentElement.lang);
const zh = lang !== 'en';
const view = document.querySelector<HTMLElement>('.browse');
const form = view?.querySelector<HTMLFormElement>('.filter-panel');
// Preserve native navigation, including the target URL and modifier keys.
for (const link of document.querySelectorAll<HTMLAnchorElement>('a.language')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    rememberLanguage(link.dataset.lang ?? '');
  });
}
const details = document.querySelector<HTMLElement>('.detail');
const allowed = (value: string | null): value is Section => sections.some((s) => s === value);

function configureRunComparison(params:URLSearchParams) {
  const add = document.querySelector<HTMLAnchorElement>('.run-detail [data-add-run]');
  if (add) {
    const {ids} = selection(params,'compare',new Set(add.dataset.runs!.split(',')),3);
    const id = add.dataset.addRun!;
    const target = new URL(add.href);
    target.search = params.toString();
    const included = ids.includes(id);
    const full = ids.length >= 3;
    if (!included && !full) ids.push(id);
    target.searchParams.set('compare',ids.join(','));
    add.textContent = included ? (({ zh: '查看批次对比', 'zh-tw': '檢視批次比較', en: 'View comparison', ja: 'シャトルの比較を見る' })[lang]) :
      full ? (({ zh: '已选 3 个批次，前往调整', 'zh-tw': '已選 3 個批次，前往調整', en: 'Three selected · edit comparison', ja: '3件選択済み・比較を編集' })[lang]) :
      (({ zh: '加入批次对比', 'zh-tw': '加入批次比較', en: 'Add to comparison', ja: '比較に追加' })[lang]);
    add.href = target.href;
  }
  return add;
}

function linkContext() {
  if (document.querySelector('[data-program-directory]')) {
    updateLanguageLinks(location.search,location.hash);
    return;
  }
  if (document.querySelector('.source-filters')) return;
  if (atlasLinks(lang)) return;
  if (landscapeLinks(lang)) return;
  const { searchParams, hash } = new URL(location.href);
  const fromDesigns=searchParams.get('from')==='designs';
  if(details && (fromDesigns || details.matches('.run-detail') || details.querySelector('.run-detail'))){
    // The breadcrumb always restores the exact selection. An explicit add
    // can extend it, but must not replace a full list.
    for(const link of details.querySelectorAll<HTMLAnchorElement>('[data-design-add]')){
      const selected=runParams(searchParams);
      const ids=selected.get(designKey)?.split(',')??[];
      if(selected.getAll(designKey).length<=1 && ids.length<3 && !ids.includes(link.dataset.designAdd!))selected.set(designKey,[...ids,link.dataset.designAdd!].join(','));
      const next=new URL(link.href);
      next.search=selected.toString();
      link.href=next.href;
    }
  }
  if(details && fromDesigns){
    const params=runParams(searchParams);
    configureRunComparison(params);
    const back=details.querySelector<HTMLAnchorElement>('.crumb')!;
    const target=new URL(href(lang,'tapeouts'),location.href);
    target.search=params.toString();
    target.hash=designAnchor;
    back.href=target.href;
    back.querySelector('span')!.textContent=({zh:'返回设计对比','zh-tw':'返回設計比較',en:'Back to design comparison',ja:'設計の比較に戻る'})[lang];
    params.set('from','designs');
    updateLanguageLinks(params.toString(),hash);
    for(const link of details.querySelectorAll<HTMLAnchorElement>('.designs :is([data-design-run],[data-design-project],[data-design-event])')){
      const context=new URL(link.href);
      context.search=params.toString();
      link.href=context.href;
    }
    return;
  }
  const wikiComparison = searchParams.get('from') === 'wiki' &&
    searchParams.get('at') === comparisonAnchor && searchParams.has(comparisonKey);
  if (document.querySelector('.run-index, .run-detail') && !wikiComparison) {
    const params = runParams(searchParams);
    const detail = document.querySelector('.run-detail');
    const original = searchParams.get('at');
    const anchor = original && /^[a-z0-9-]+$/.test(original) ? original : location.pathname.split('/').at(-2);
    const context = new URLSearchParams(params);
    if (detail && anchor && params.size) context.set('at', anchor);
    const add=configureRunComparison(params);
    updateLanguageLinks((detail && original ? context : params).toString(), hash);
    for (const link of document.querySelectorAll<HTMLAnchorElement>('.run-detail .crumb, .run-detail .run-link')) {
      const target = new URL(link.href);
      if (link === add || target.origin !== location.origin) continue;
      const back = link.classList.contains('crumb');
      target.search = (back ? params : context).toString();
      if (back && params.size && anchor) target.hash = 'run-' + anchor;
      link.href = target.href;
    }
    return;
  }
  if (document.querySelector('#following') && searchParams.size) {
    // The follow preview validates the whole query, including repeated and
    // unsupported fields. Translating the page must not loosen its criteria.
    if ([comparisonKey, 'purpose', 'layer', 'access', 'role','design','run'].some(key => searchParams.has(key))) {
      updateLanguageLinks(location.search, 'following');
      return;
    }
    const next = new URLSearchParams();
    // A malformed or repeated condition must stay invalid across translation.
    for (const [key,value] of searchParams)
      if (['project','topic','entity','scope','uses','region','placeRole'].includes(key)) next.append(key,value);
      else next.set('invalid','1');
    updateLanguageLinks(next.toString(),'following');
    return;
  }
  const query = listParams(searchParams);
  if (view?.dataset.section === 'wiki' || searchParams.get('from') === 'wiki')
    retainProjectComparison(query, searchParams);
  if (view?.querySelector('.invalid-subject:not([hidden])')) {
    query.delete('project');
    query.delete('scope');
    query.set('entity','!invalid');
  }
  const guides = view?.querySelectorAll<HTMLDetailsElement>('[data-trail]');
  if (guides?.length) {
    const open=[...guides].find(g=>g.open);
    if (open) query.set('trail',open.dataset.trail!);
    else query.delete('trail');
  }
  const from = searchParams.get('from');
  const anchor = searchParams.get('at');
  const retain = details && allowed(from);
  if (retain) {
    const back = details.querySelector<HTMLAnchorElement>('.crumb')!;
    const target = new URL(href(lang, from), location.href);
    target.search = query.toString();
    if (anchor && /^[a-z0-9-]+$/.test(anchor)) {
      target.hash = wikiComparison ? comparisonAnchor : 'entry-' + anchor;
      query.set('at', anchor);
    }
    query.set('from', from);
    back.href = target.href;
    back.querySelector('span')!.textContent = lang === 'ja' ? nav[from][lang]+'に戻る' : (zh ? '返回' : 'Back to ') + nav[from][lang];
  }
  const translated = new URLSearchParams(query);
  if (searchParams.has('feature')) translated.set('feature', searchParams.get('feature')!);
  updateLanguageLinks(translated.toString(), hash);
  if (!view && !retain) return;
  const area = view ?? details!;
  // This control sits outside any individual row, including in event view.
  const open=view?.querySelector<HTMLAnchorElement>('.subject-wiki');
  if (open && !open.parentElement!.hidden) {
    const params=new URLSearchParams(query);
    params.set('from',view!.dataset.section!);
    params.set('at','subject-link');
    const target=new URL(open.href);
    target.search=params.toString();
    open.id='entry-subject-link';
    // Only the entry and role are offered for following. Other filters remain here.
    open.href=target.href;
  }
  for (const link of area.querySelectorAll<HTMLAnchorElement>(
    '.record, .event-row, .report-list a, .evidence-pair .pair-subject, .evidence-pair h3 a, .projects a, .source-list-link, .coverage a, .shared-event, .contributions div a, [data-stop], .window-source',
  )) {
    const target = new URL(link.href);
    const params = new URLSearchParams(query);
    if(view && link.classList.contains('window-source')){
      params.set('from','news');
      params.set('at',link.id.slice(6));
    } else if (view && link.dataset.stop) {
      params.set('trail',link.dataset.stop);
      params.set('from','timeline');
      params.set('at',link.id.slice(6));
    } else if (view && params.size) {
      params.set('from', view.dataset.section!);
      const group=link.closest<HTMLElement>('[data-coverage]');
      params.set('at', group ? 'coverage-'+group.dataset.coverage : link.closest<HTMLElement>('[data-entry]')!.dataset.entry!);
    }
    target.search = params.toString();
    link.href = target.href;
  }
}

const atlas = document.querySelector<HTMLElement>('.atlas');
if (atlas) setupAtlas(atlas,lang);
const landscapeFilter = document.querySelector<HTMLFormElement>('.land-filters');
if (landscapeFilter) setupLandscape(landscapeFilter, lang);
if (document.querySelector('.run-index, .run-detail')) setupRuns(lang);

if (view && form) {
  const entries = Array.from(view.querySelectorAll<HTMLElement>('[data-entry]'), (node) => ({
    node,
    meta: JSON.parse(node.dataset.filter!) as FilterRow,
  }));
  const empty = view.querySelector<HTMLElement>('.no-results')!;
  const results = view.querySelector<HTMLElement>('.directory')!;
  const more = form.querySelector<HTMLButtonElement>('.filter-toggle')!;
  // The live form owns one set of controls and URL state, including inside the dialog.
  const panel = form.querySelector<HTMLDialogElement>('#filter-dialog')!;
  const fields = form.querySelector<HTMLElement>('.filter-fields')!;
  const order = form.querySelector<HTMLElement>('.order');
  const status = form.querySelector<HTMLElement>('.results-status')!;
  const heading = form.querySelector<HTMLElement>('.view-control')!;
  const modeControl = heading.firstElementChild!;
  more.onclick = () => {
    panel.querySelector('header')!.after(fields);
    fields.prepend(modeControl);
    if (order) fields.append(order);
    more.setAttribute('aria-expanded','true');
    panel.showModal();
  };
  // Restore synchronously. A queued close event could steal focus from the next link.
  const closeFilters = () => {
    if (!panel.open) return;
    panel.close();
    heading.append(modeControl);
    panel.before(fields);
    if (order) status.append(order);
    more.setAttribute('aria-expanded','false');
    more.focus({preventScroll:true});
  };
  panel.querySelectorAll('[data-finish]').forEach(button=>button.addEventListener('click', closeFilters));
  panel.addEventListener('cancel',event=>{ event.preventDefault(); closeFilters(); });
  panel.addEventListener('click',event=>{
    if (event.target!==panel) return;
    const rect=panel.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) closeFilters();
  });
  const year = form.querySelector<HTMLSelectElement>('select[name=year]')!;
  const selector = view.querySelector<HTMLButtonElement>('[data-select-year]');
  const bars = [...view.querySelectorAll<HTMLButtonElement>('[data-histogram]')];
  if (selector) selector.onclick = () => { more.click(); year.focus(); };
  for (const bar of bars) bar.onclick=()=>{
    year.value=year.value===bar.dataset.histogram ? '' : bar.dataset.histogram!;
    refresh(true);
  };

  bindFunctions(form);
  let badRole=false;
  const picker = form.querySelector<HTMLSelectElement>('select[name=project]')!;
  const scope = form.querySelector<HTMLSelectElement>('select[name=scope]');
  let invalid=false;
  let entityMode=false;
  const coverage = setupCoverage(view,entries,lang);
  const archiveWindow=setupNewsWindow(form,lang,()=>refresh(true,true));
  const guides = [...view.querySelectorAll<HTMLDetailsElement>('[data-trail]')];
  for (const guide of guides) guide.addEventListener('toggle',()=>{
    if (guide.open) for (const other of guides) if (guide!==other) other.open=false;
    const url=new URL(location.href);
    const trail=guides.find(g=>g.open)?.dataset.trail;
    if (trail=== (url.searchParams.get('trail') ?? undefined)) return;
    if (trail) url.searchParams.set('trail',trail);
    else url.searchParams.delete('trail');
    url.hash='';
    history.replaceState(null,'',url);
    linkContext();
  });
  const tracks = setupTracks(form, entries.map(entry => entry.meta), () => refresh(true));

  function refresh(update: boolean, push=false) {
    const values = new URLSearchParams();
    new FormData(form!).forEach((value, key) => {
      // Unselected controls are absent. Empty values in shared URLs still fail closed.
      if(value==='' && ['geo','region','placeRole','layer','access','purpose'].includes(key)) return;
      values.append(key,String(value));
    });
    if (badRole) values.set('role','invalid');
    const roles = values.getAll('role');
    if (roles.length) values.set('role',roles.join(','));
    if (scope) {
      const current=picker.value;
      if (!current) scope.value='';
      view!.querySelector<HTMLElement>('.subject-line')!.hidden=!current || invalid;
      view!.querySelector<HTMLElement>('.invalid-subject')!.hidden=!invalid;
      const follow=view!.querySelector<HTMLAnchorElement>('.follow-scope')!;
      follow.href=href(lang,'resources')+'?entity='+current+'&scope='+(scope.value||'all')+'#following';
      view!.querySelector<HTMLAnchorElement>('.subject-wiki')!.href=href(lang,current?'wiki/'+current:'wiki');
      if (invalid) {
        values.set('entity','!invalid');
      } else if (current && (entityMode || scope.value || picker.selectedOptions[0]?.dataset.kind!=='project')) {
        values.delete('project');
        values.set('entity',current);
      }
      if (!scope.value) values.delete('scope');
    }
    archiveWindow?.append(values);
    const params = listParams(values);
    const trail=guides.find(g=>g.open)?.dataset.trail;
    if (trail) params.set('trail',trail);
    tracks?.(params);
    if (selector) {
      for (const bar of bars) bar.setAttribute('aria-pressed',String(bar.dataset.histogram===year.value));
      const selected=bars.find(bar=>bar.dataset.histogram===year.value);
      selector.firstChild!.textContent=year.selectedOptions[0].text+' ';
      const total=Number(selected?.dataset.total ?? entries.length);
      const marked=Number(selected?.dataset.marked ?? bars.reduce((n,b)=>n+Number(b.dataset.marked),0));
      view!.querySelector('[data-year-description]')!.textContent=lang === 'ja' ? total+'件の出来事 · 主な節目'+marked+'件' : zh?
        total+(lang === 'zh-tw' ? ' 筆事件 · ' : ' 条事件 · ')+marked+(lang === 'zh-tw' ? ' 個里程碑' : ' 个里程碑'):total+' events · '+marked+' milestones';
    }
    const oldest = params.get('order') === 'oldest';
    const selection=coverage?.select(params);
    archiveWindow?.render(params,selection);
    let count = 0;
    for (const { node, meta } of entries) {
      node.hidden = selection?!selection.ids.has(node.dataset.entry!):!matches(meta, params);
      if (!node.hidden) count++;
    }
    const byDate = (a: string, b: string) =>
      !a ? Number(!!b) : !b ? -1 : (oldest ? 1 : -1) * a.localeCompare(b);
    for (const group of view!.querySelectorAll<HTMLElement>('.result-group')) {
      const list = group.querySelector('ul')!;
      const visible = list.querySelectorAll('li:not([hidden])').length;
      group.hidden = !visible;
      const year = group.dataset.period;
      if (year) {
        const link = view!.querySelector<HTMLAnchorElement>('[data-year="' + year + '"]')!;
        link.hidden = !visible;
        link.querySelector('span')!.textContent = String(visible);
      }
      if (view!.dataset.section !== 'wiki') {
        const sorted = Array.from(list.children) as HTMLElement[];
        sorted.sort((a, b) => byDate(a.dataset.date!, b.dataset.date!)).forEach((node) => list.append(node));
      }
    }
    const groups = Array.from(view!.querySelectorAll<HTMLElement>('.result-group[data-period]'));
    const rail = view!.querySelector<HTMLElement>('.years');
    if (rail) rail.hidden = groups.filter((g) => !g.hidden).length < 2;
    if (groups.length > 1)
      groups
        .sort((a, b) => byDate(a.dataset.period!, b.dataset.period!))
        .forEach((group) => {
          group.parentElement!.append(group);
          const link = view!.querySelector<HTMLElement>('[data-year="' + group.dataset.period + '"]')!;
          link.parentElement!.append(link);
        });
    const summary=coverage?.render(params,selection);
    const grouped=summary!==undefined;
    view!.querySelector<HTMLElement>('[data-list-summary]')!.hidden=grouped;
    const description=view!.querySelector<HTMLElement>('[data-group-summary]');
    if (description) description.hidden=!grouped;
    empty.hidden = grouped ? !view!.querySelector<HTMLElement>('.coverage')!.hidden : !!count;
    results.hidden = grouped || !count;
    form!.querySelector('[data-count]')!.textContent = summary ?? resultCount(count, lang);
    form!.querySelector<HTMLButtonElement>('.reset')!.hidden = ![...params.keys()].some(key => key !== 'view' && key !== 'trail');
    const chips = form!.querySelector<HTMLElement>('.active-filters')!;
    chips.replaceChildren();
    for (const input of form!.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '#filters select, #filters input, .role-options input:checked',
    )) {
      const field=input===picker && params.has('entity') ? 'entity' : input.name;
      if (!params.has(field) || invalid && input===picker || (input instanceof HTMLSelectElement && input.selectedIndex < 0)) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.dataset.filterName = input.name;
      const text =
        input instanceof HTMLSelectElement
          ? input.selectedOptions[0].text
          : input.parentElement!.textContent!.trim();
      chip.textContent = text;
      chip.setAttribute('aria-label', (({ zh: '移除筛选条件 ', 'zh-tw': '移除篩選條件 ', en: 'Remove filter ', ja: '絞り込み条件を削除：' })[lang]) + text);
      chip.onclick = () => {
        if (input===picker) { entityMode=false; invalid=false; }
        if (input instanceof HTMLSelectElement) input.value = '';
        else input.checked = false;
        refresh(true);
        if (input.offsetWidth) input.focus();
        else more.focus();
      };
      chips.append(chip);
    }
    more.querySelector('span')!.textContent = chips.childElementCount
      ? '(' + chips.childElementCount + ')'
      : '';
    if (update) {
      const url = new URL(location.href);
      if (view!.dataset.section === 'wiki') retainProjectComparison(params, url.searchParams);
      url.search = params.toString();
      url.hash = '';
      if(push && url.href!==location.href)history.pushState(null,'',url);
      else history.replaceState(null, '', url);
      if (view!.dataset.section === 'wiki') window.dispatchEvent(new Event('archivechange'));
    }
    linkContext();
  }

  function restore() {
    const raw=new URLSearchParams(location.search);
    const params = listParams(raw);
    badRole=params.get('role')==='invalid';
    const idFilter=params.get('entity') ?? params.get('project');
    entityMode=params.has('entity');
    const found=[...picker.options].find(o=>o.value===idFilter);
    invalid=!!scope && !!idFilter && (!found || (params.has('project') && found.dataset.kind!=='project'));
    // A navigation link can outlive a year, topic or region. Validate
    // against actual options before a native select can drop a constraint.
    if (scope && idFilter) {
      for (const name of ['year','topic','region','geo','placeRole','yearBasis','milestone','type','role','q','view','order']) {
        if (!raw.has(name)) continue;
        const value=raw.get(name)!;
        const fields=[...form!.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[name="'+name+'"]')];
        if(raw.getAll(name).length!==1 || !fields.length || !fields.some(el=>
          el instanceof HTMLSelectElement ? [...el.options].some(o=>o.value===value) :
          el.type==='search' ? value.length<=120 : el.value===value)) invalid=true;
      }
    }
    if (scope && !invalid && idFilter) params.set('project',idFilter);
    if (invalid) params.delete('project');
    for(const g of guides) g.open=g.dataset.trail===params.get('trail');
    const alternate = coverage ? 'events' : 'tracks';
    for (const el of form!.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')) {
      const value = params.get(el.name) ?? (el.name==='yearBasis'?'published':'');
      if(el instanceof HTMLSelectElement && ['placeRole','geo','region','year','topic','layer','access','purpose'].includes(el.name) &&
         value && ![...el.options].some(o=>o.value===value)) {
        el.add(new Option((({ zh: '无匹配条件', 'zh-tw': '無符合的條件', en: 'Unavailable', ja: '該当する条件なし' })[lang])+' · '+value,value));
      }
      if (el instanceof HTMLInputElement && ['radio', 'checkbox'].includes(el.type))
        el.checked = el.name === 'role' ? value.split(',').includes(el.value) : el.value === (el.name === 'view' && value !== alternate ? '' : value);
      else {
        el.value = value;
        if (el instanceof HTMLSelectElement && el.selectedIndex < 0) el.selectedIndex = 0;
      }
    }
    archiveWindow?.restore(params);
    refresh(false);
    const id = location.hash.slice(1);
    if(id.startsWith('entry-omitted-')){
      const extra=view!.querySelector<HTMLDetailsElement>('[data-omitted]');
      if(extra)extra.open=true;
    }
    if (id.startsWith('entry-') || id.startsWith('guide-') || id.startsWith('year-')) requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  form.addEventListener('input', event => {
    if (event.target instanceof HTMLInputElement && event.target.name==='role') badRole=false;
    if (event.target===picker) { invalid=false; entityMode=false; }
    refresh(true);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    closeFilters();
    refresh(true);
  });
  form.addEventListener('reset', () => {
    badRole=false;
    invalid=false;
    entityMode=false;
    const mode = form.querySelector<HTMLInputElement>('input[name=view]:checked');
    window.setTimeout(() => {
      if (mode) mode.checked = true;
      refresh(true);
    }, 0);
  });
  view.querySelector<HTMLButtonElement>('[data-clear]')!.onclick = () => {
    form.reset();
    form.querySelector('input[type=search]')?.scrollIntoView({ block: 'center' });
    form.querySelector<HTMLInputElement>('input[type=search]')?.focus();
  };
  window.addEventListener('popstate', restore);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) restore();
  });
  restore();
} else linkContext();

window.addEventListener('popstate', linkContext);
window.addEventListener('pageshow', linkContext);
window.addEventListener('archivechange', linkContext);
window.addEventListener('hashchange', linkContext);

function shareAddress() {
  const url = new URL(location.href);
  const landscape = document.querySelector('.landscape');
  const detail = document.querySelector<HTMLElement>('[data-runs]');
  if (url.searchParams.get('from')==='designs' || (!landscape && !detail && !document.querySelector('.run-index'))) return url.href;
  const params = landscape ? landscapeParams(url.searchParams) : runParams(url.searchParams);
  const key = landscape ? 'uses' : 'compare';
  const available = detail ? detail.dataset.runs!.split(',') : landscape
    ? [...document.querySelectorAll<HTMLElement>('[data-uses]')].map(el=>el.dataset.uses!)
    : [...document.querySelectorAll('.run-line')].map(el=>el.id.slice(4));
  const {ids} = selection(params,key,new Set(available),landscape ? Infinity : 3);
  if (ids.length) params.set(key,ids.join(','));
  else params.delete(key);
  url.search = params.toString();
  url.hash = '';
  return url.href;
}

document.querySelectorAll<HTMLButtonElement>('[data-share]').forEach((button) => {
  let timer: number;
  const label = button.querySelector('span')!;
  const original = label.textContent;
  button.addEventListener('click', async () => {
    const url = new URL(shareAddress());
    if (button.hasAttribute('data-share-designs')) url.hash = designAnchor;
    if (button.hasAttribute('data-share-projects')) url.hash = comparisonAnchor;
    const address = url.href;
    try {
      await navigator.clipboard.writeText(address);
      label.textContent = ({ zh: '已复制', 'zh-tw': '已複製', en: 'Copied', ja: 'コピーしました' })[lang];
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        label.textContent = original;
      }, 2000);
    } catch {
      window.prompt(({ zh: '复制以下链接', 'zh-tw': '複製以下連結', en: 'Copy this link', ja: 'リンクをコピー' })[lang], address);
    }
  });
});
