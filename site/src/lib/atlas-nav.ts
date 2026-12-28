import type { Language } from '../../../schemas/archive';
import { matchesScope, groupEvents, intensity, type MapPoint } from './atlas';
import { href, nav } from './i18n';

function atlasQuery(input: URLSearchParams) {
  const params = new URLSearchParams();
  for (const key of ['role', 'year', 'topic', 'region', 'zoom']) {
    const values=input.getAll(key);
    if(values.length) params.set(key,values.length===1 && /^[a-z0-9-]{1,64}$/.test(values[0]) ? values[0] : 'invalid');
  }
  return params;
}

export function atlasLinks(lang: Language, peer: string) {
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
    back.querySelector('span')!.textContent = (lang==='zh'?'返回':'Back to ') + nav.atlas[lang];
  }
  const translated = new URL(peer);
  translated.search = query.toString();
  translated.hash = url.hash;
  document.querySelector<HTMLAnchorElement>('.language')!.href = translated.href;
  return true;
}

export function setupAtlas(page: HTMLElement, lang: Language) {
  const zh = lang==='zh';
  const form = page.querySelector<HTMLFormElement>('form')!;
  const fields = [...form.querySelectorAll('select')];
  const region = form.querySelector<HTMLSelectElement>('[name=region]')!;
  const rows = [...page.querySelectorAll<HTMLElement>('[data-atlas-row]')].map(node=>({
    node, matches: JSON.parse(node.dataset.atlasRow!) as MapPoint[],
    link: node.querySelector<HTMLAnchorElement>('.atlas-event')!,
  }));
  const points = rows.flatMap(r=>r.matches);
  const missing = JSON.parse(page.querySelector<HTMLElement>('[data-missing]')!.dataset.missing!) as [string,string[]][];
  const unknownLink = page.querySelector<HTMLAnchorElement>('.atlas-overview a')!;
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
    page.querySelector('[data-coverage-count]')!.textContent=known+' / '+denominator;
    page.querySelector('[data-percent]')!.textContent=denominator?(100*known/denominator).toFixed(1)+'%':'—';
    const query=new URLSearchParams({region:'unknown'});
    if(scope.year) query.set('year',scope.year);
    if(scope.topic) query.set('topic',scope.topic);
    unknownLink.href=href(lang,'timeline')+'?'+query;
    unknownLink.hidden=!unknown;
    unknownLink.textContent=unknown+(zh?' 个事件无已核实地区 ↗':' events without a confirmed region ↗');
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
      title.textContent = label+' · '+(counts.get(code) ?? (zh?'数据不足':'Insufficient data'));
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
      button.setAttribute('aria-label',button.dataset.label+' · '+n+(zh?' 个事件':n===1?' event':' events'));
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
      : (zh?'查看 ':'View ')+total+(zh?' 个事件 ↓':total===1?' event ↓':' events ↓');
    for (const {node,matches,link} of rows) {
      const point=matches[0];
      node.hidden = !visible.has(point.id);
      if (node.hidden) continue;
      const included=matches.map(p=>(!region.value || region.value===p.region) &&
        (!params.get('role') || params.get('role')===p.role));
      for(const el of node.querySelectorAll<HTMLElement>('[data-match]')) el.hidden=!included[Number(el.dataset.match)];
      for(const el of node.querySelectorAll<HTMLElement>('[data-evidence-for]'))
        el.hidden=!el.dataset.evidenceFor!.split(',').some(idx=>included[Number(idx)]);
      const target = new URL(link.href);
      target.search = params.toString();
      target.searchParams.set('at',point.id);
      target.searchParams.set('from','atlas');
      link.href = target.href;
    }
    const label = active || (zh?'关联事件':'Matching events');
    page.querySelector('[data-results]')!.textContent = label + ' · ' + visible.size;
    empty.hidden = !!visible.size;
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
    for (const field of fields) {
      const value = query.get(field.name)??'';
      // Never broaden a saved selection when a country has no outline or a
      // withdrawal removed the last event in a year. Use the reviewed options.
      if (value && ![...field.options].some(o=>o.value===value)) {
        field.add(new Option(value.toUpperCase()+(zh?' · 数据不足':' · Insufficient data'),value));
      }
      field.value = value;
      if (field.selectedIndex < 0) field.selectedIndex = 0;
    }
    zoom = query.get('zoom')==='europe' && european.size ? 'europe' : 'world';
    render(false);
    const id = location.hash.slice(1);
    if (id.startsWith('atlas-')) requestAnimationFrame(()=>document.getElementById(id)?.focus());
  }
  form.addEventListener('change',e=>{if(e.target===region) focusRegion();render()});
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('reset',()=>window.setTimeout(()=>{zoom='world';render()},0));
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
