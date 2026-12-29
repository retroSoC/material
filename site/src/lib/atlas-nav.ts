import { updateLanguageLinks } from './language-preference';
import type { Language } from '../../../schemas/archive';
import { matchesScope, groupEvents, intensity, type MapPoint } from './atlas';
import { geoGroups, geoLabels, matchesGeo, type GeoGroup } from './places';
import { href, nav } from './i18n';

function atlasQuery(input: URLSearchParams) {
  const params = new URLSearchParams();
  for (const key of ['role', 'year', 'topic', 'region', 'zoom','geo']) {
    const values=input.getAll(key);
    if(values.length) params.set(key,values.length===1 && /^[a-z0-9-]{1,64}$/.test(values[0]) ? values[0] : 'invalid');
  }
  return params;
}

export function atlasLinks(lang: Language) {
  const url = new URL(location.href);
  const back = url.searchParams.get('from') === 'atlas' && document.querySelector<HTMLAnchorElement>('.detail .crumb');
  if (!back && !document.querySelector('.atlas')) return false;
  const query = atlasQuery(url.searchParams);
  if (back) {
    const target = new URL(href(lang,'atlas'),location.href);
    target.search = query.toString();
    const id = url.searchParams.get('at');
    if (id && /^[a-z0-9-]+$/.test(id)) {
      target.hash = 'atlas-' + id;
      query.set('at',id);
    }
    query.set('from','atlas');
    back.href = target.href;
    back.querySelector('span')!.textContent = (({ zh: '返回', 'zh-tw': '返回', en: 'Back to ', ja: '戻る' })[lang]) + nav.atlas[lang];
  }
  updateLanguageLinks(query.toString(), url.hash);
  return true;
}

export function setupAtlas(page: HTMLElement, lang: Language) {
  const zh = lang!=='en';
  const form = page.querySelector<HTMLFormElement>('form')!;
  const fields = [...form.querySelectorAll('select')];
  const region = form.querySelector<HTMLSelectElement>('[name=region]')!;
  const rows = [...page.querySelectorAll<HTMLElement>('[data-atlas-row]')].map(node=>({
    node, matches: JSON.parse(node.dataset.atlasRow!) as MapPoint[],

  }));
  const points = rows.flatMap(r=>r.matches);
  const missing = JSON.parse(page.querySelector<HTMLElement>('[data-missing]')!.dataset.missing!) as [string,string[]][];
  const unknownLink = page.querySelector<HTMLAnchorElement>('.atlas-overview a')!;
  const tabs=[...page.querySelectorAll<HTMLButtonElement>('[data-geo]')];
  const role=form.querySelector<HTMLSelectElement>('[name=role]')!;
  const unplaced=[...page.querySelectorAll<HTMLElement>('[data-unplaced]')].map(node=>({
    node, event: JSON.parse(node.dataset.unplaced!) as {id:string;year:string;topics:string[];geo:GeoGroup}
  }));
  let mode='located';
  function linkEvent(node:HTMLElement,id:string,params:URLSearchParams) {
    const url=new URL(href(lang,'events/'+id),location.href);
    url.search=params.toString();
    url.searchParams.set('from','atlas');
    url.searchParams.set('at',id);
    node.querySelector<HTMLAnchorElement>('.atlas-event')!.href=url.href;
    url.hash='correction';
    node.querySelector<HTMLAnchorElement>('.geo-correct')!.href=url.href;
  }
  const regions = [...page.querySelectorAll<HTMLButtonElement>('.atlas-list [data-region]')];
  const european = new Set(regions.filter(b=>b.dataset.europe==='true').map(b=>b.dataset.region!));
  const buttons = [...page.querySelectorAll<HTMLButtonElement>('[data-region]')];
  const cluster = page.querySelector<HTMLButtonElement>('[data-cluster]');
  const empty = page.querySelector<HTMLElement>('.atlas-empty')!;
  const views = [...page.querySelectorAll<HTMLButtonElement>('[data-view]')];
  const map = page.querySelector<SVGSVGElement>('.atlas-earth')!;
  const shapes = [...map.querySelectorAll<SVGPathElement>('[data-country]')];
  let zoom = 'world';
  function render(write = true) {
    const params = new URLSearchParams();
    fields.forEach(field=>{ if (field.value) params.set(field.name,field.value); });
    if(mode!=='located') params.set('geo',mode);
    if (zoom==='europe') params.set('zoom',zoom);
    const {counts,visible,total} = groupEvents(points,{
      role: params.get('role')??'', year: params.get('year')??'', topic: params.get('topic')??'',
      region: region.value,
    });
    const scope={year:params.get('year')??'',topic:params.get('topic')??''};
    const euroCount=groupEvents(points.filter(p=>european.has(p.region)),{...scope,role:params.get('role')??'',region:''}).total;
    const known=groupEvents(points,{...scope,role:'',region:''}).total;
    const unknown=missing.filter(([year,topics])=>matchesScope({year,topics},scope)).length;
    const denominator=known+unknown;
    const mapped=mode==='located'||mode==='all';
    const scoped=unplaced.filter(({event})=>matchesScope(event,scope));
    const valid=geoGroups.includes(mode as keyof typeof geoLabels);
    const evidenceOnly=valid && !mapped;
    for (const tab of tabs) {
      const key=tab.dataset.geo!;
      tab.setAttribute('aria-pressed',String(mode===key));
      tab.querySelector('b')!.textContent=String(key==='all'?denominator:key==='located'?known:
        scoped.filter(({event})=>event.geo===key).length);
    }
    page.querySelector<HTMLElement>('.atlas-grid')!.hidden=evidenceOnly;
    const explain=page.querySelector<HTMLElement>('[data-explain]')!;
    explain.hidden=!evidenceOnly;
    explain.textContent=mode==='online'?(({ zh: '线上参与不代表实体会场。', 'zh-tw': '線上參與不代表實體會場。', en: 'Online participation does not tell us where the event was held.', ja: 'オンライン参加の記録だけでは、実際の会場は分かりません。' })[lang]):
      mode==='planned'?(({ zh: '这些是预定会场。活动是否举行需查阅后续记录。', 'zh-tw': '這些是預定會場。活動是否舉行需查閱後續紀錄。', en: 'These venues were announced. Check later records for confirmation.', ja: '開催が予定されていた会場です。実際に開催されたかどうかは、後日の記録をご確認ください。' })[lang]):
      (({ zh: '证据暂时无法确认地区。可在事件下提交更正线索。', 'zh-tw': '證據暫時無法確認地區。可在事件下提交更正線索。', en: 'The sources do not confirm a region. You can suggest a correction on the event page.', ja: '資料から地域を特定できません。各出来事のページで訂正を提案できます。' })[lang]);
    for(const field of [region,role])field.parentElement!.hidden=evidenceOnly && !field.value;
    const geoParams=new URLSearchParams(params);
    geoParams.delete('zoom');
    if(role.value) geoParams.set('placeRole',role.value);
    geoParams.delete('role');
    if(!geoParams.has('geo'))geoParams.set('geo','located');
    for(const a of page.querySelectorAll<HTMLAnchorElement>('[data-geo-link]')){
      const section=a.dataset.geoLink!;
      const query=new URLSearchParams(geoParams);
      if(section==='news')query.set('yearBasis','event');
      a.href=href(lang,section)+'?'+query;
    }
    const follow=page.querySelector<HTMLAnchorElement>('[data-geo-follow]')!;
    follow.hidden=!mapped || !region.value || !visible.size || !!scope.year || !!scope.topic;
    if(!follow.hidden){
      const query=new URLSearchParams({region:region.value});
      if(role.value)query.set('placeRole',role.value);
      follow.href=href(lang,'resources')+'?'+query+'#following';
    }
    let unmatched=0;
    for(const {node,event} of unplaced) {
      node.hidden=!matchesScope(event,scope) || !matchesGeo({geo:event.geo,pairs:[]},
        {geo:mode,region:region.value,placeRole:role.value});
      if(!node.hidden){unmatched++;linkEvent(node,event.id,params)}
    }
    const resultCount=(mapped?visible.size:0)+unmatched;
    page.querySelector('[data-coverage-count]')!.textContent=known+' / '+denominator;
    page.querySelector('[data-percent]')!.textContent=denominator?(100*known/denominator).toFixed(1)+'%':'—';
    const query=new URLSearchParams({region:'unknown'});
    if(scope.year) query.set('year',scope.year);
    if(scope.topic) query.set('topic',scope.topic);
    unknownLink.href=href(lang,'timeline')+'?'+query;
    unknownLink.hidden=!unknown;
    unknownLink.textContent=unknown+(({ zh: ' 个事件无已核实地区 ↗', 'zh-tw': ' 筆事件尚未確認地區 ↗', en: ' events without a confirmed region ↗', ja: '件の出来事で地域が未確認 ↗' })[lang]);
    const max = Math.max(1,...counts.values());
    for (const node of page.querySelectorAll<HTMLElement>('[data-overlay]')) {
      node.hidden = node.dataset.overlay !== zoom;
      if (!node.hidden) map.setAttribute('viewBox',node.dataset.box!);
    }
    views.forEach(b=>b.setAttribute('aria-pressed',String(zoom===b.dataset.view)));
    for (const shape of shapes) {
      const code = shape.dataset.country!;
      shape.dataset.level = String(intensity(counts.get(code)??0));
      shape.classList.toggle('chosen',code===region.value && counts.has(code));
      const title = shape.querySelector('title')!;
      const label = regions.find(r=>r.dataset.region===code)?.dataset.label ?? code.toUpperCase();
      title.textContent = label+' · '+(counts.get(code) ?? (({ zh: '数据不足', 'zh-tw': '資料不足', en: 'Insufficient data', ja: '資料不足' })[lang]));
    }
    if (cluster) {
      cluster.hidden = !euroCount;
      cluster.querySelector('b')!.textContent = String(euroCount);
      cluster.classList.toggle('chosen',european.has(region.value));
    }
    for (const line of page.querySelectorAll<SVGElement>('[data-leader]')) {
      const code = line.dataset.leader!;
      line.style.display = (code==='europe'?euroCount:counts.get(code)) ? '' : 'none';
    }
    for (const button of buttons) {
      const code = button.dataset.region!;
      const n = counts.get(code)??0;
      const selected = code===region.value;
      button.setAttribute('aria-pressed',String(selected));
      button.setAttribute('aria-label',button.dataset.label+' · '+n+(lang === 'ja' ? '件' : zh?(lang === 'zh-tw' ? ' 個事件' : ' 个事件'):n===1?' event':' events'));
      button.querySelector('b')!.textContent = String(n);
      const bar = button.querySelector('i');
      if (bar) {
        bar.style.setProperty('--width',100*n/max+'%');
        button.hidden = !n && !selected;
      } else button.hidden = !n;
    }
    const inset=page.querySelector<HTMLElement>('[data-inset]');
    if(inset) inset.hidden=!inset.querySelector('button:not([hidden])');
    page.querySelector('[data-region-count]')!.textContent = String(counts.size);
    const active = region.value ? region.selectedOptions[0].text : '';
    page.querySelector('[data-map-total]')!.textContent = active
      ? active+' · '+visible.size+' / '+total+' ↓'
      : (({ zh: '查看 ', 'zh-tw': '檢視 ', en: 'View ', ja: '表示：' })[lang])+resultCount+(lang === 'ja' ? '件 ↓' : zh?(lang === 'zh-tw' ? ' 個事件 ↓' : ' 个事件 ↓'):resultCount===1?' event ↓':' events ↓');
    for (const {node,matches} of rows) {
      const point=matches[0];
      node.hidden = !mapped || !visible.has(point.id);
      if (node.hidden) continue;
      const included=matches.map(p=>(!region.value || region.value===p.region) &&
        (!params.get('role') || params.get('role')===p.role));
      for(const el of node.querySelectorAll<HTMLElement>('[data-match]')) el.hidden=!included[Number(el.dataset.match)];
      for(const el of node.querySelectorAll<HTMLElement>('[data-evidence-for]'))
        el.hidden=!el.dataset.evidenceFor!.split(',').some(idx=>included[Number(idx)]);
      linkEvent(node,point.id,params);
    }
    const label = active || (valid?geoLabels[mode as keyof typeof geoLabels][lang]:(({ zh: '无效筛选', 'zh-tw': '無效篩選', en: 'Invalid selection', ja: '無効な条件' })[lang]));
    page.querySelector('[data-results]')!.textContent = label + ' · ' + resultCount;
    empty.hidden = !!resultCount;
    if (write) {
      const url = new URL(location.href);
      url.search = params.toString();
      url.hash = '';
      history.replaceState(null,'',url);
      window.dispatchEvent(new Event('archivechange'));
    }
  }
  function focusRegion() {
    zoom = european.has(region.value) ? 'europe' : 'world';
  }
  function select(code:string) {
    region.value = region.value===code ? '' : code;
    if (region.value) focusRegion();
    render();
  }
  function restore() {
    const query = atlasQuery(new URLSearchParams(location.search));
    mode=query.get('geo')??'located';
    for (const field of fields) {
      const value = query.get(field.name)??'';
      // Never broaden a saved selection when a country has no outline or a
      // withdrawal removed the last event in a year. Use the reviewed options.
      if (value && ![...field.options].some(o=>o.value===value)) {
        field.add(new Option(value.toUpperCase()+(({ zh: ' · 数据不足', 'zh-tw': ' · 資料不足', en: ' · Insufficient data', ja: ' · 資料不足' })[lang]),value));
      }
      field.value = value;
      if (field.selectedIndex < 0) field.selectedIndex = 0;
    }
    zoom = query.get('zoom')==='europe' && european.size ? 'europe' : 'world';
    render(false);
    const id = location.hash.slice(1);
    if (id.startsWith('atlas-')) requestAnimationFrame(()=>document.getElementById(id)?.focus());
  }
  for(const tab of tabs)tab.onclick=()=>{
    mode=tab.dataset.geo!;
    region.value='';role.value='';zoom='world';render();
  };
  form.addEventListener('change',e=>{if(e.target===region) focusRegion();render()});
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('reset',()=>window.setTimeout(()=>{zoom='world';mode='located';render()},0));
  empty.querySelector('button')!.onclick = () => {form.reset();fields[0].focus()};
  for (const button of buttons) button.onclick = () => select(button.dataset.region!);
  for (const view of views) view.onclick = () => {zoom=view.dataset.view!;render()};
  if (cluster) cluster.onclick = () => {zoom='europe';render();views[1].focus()};
  for (const path of shapes) {
    path.onclick = () => { if (path.dataset.level!=='0') select(path.dataset.country!) };
  }
  window.addEventListener('popstate',restore);
  window.addEventListener('pageshow',e=>{if(e.persisted) restore()});
  restore();
}
