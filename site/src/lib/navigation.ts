import { atlasLinks, setupAtlas } from './atlas-nav';
import { setupTracks } from './tracks';
import { selection } from './selections';
import { setupLandscape, landscapeLinks, landscapeParams } from './landscape-nav';
import { runParams, setupRuns } from './run-filters';
import { listParams, matches, sections, type FilterRow, type Section } from './browse';
import { href, nav } from './i18n';
import type { Language } from '../../../schemas/archive';

const lang = document.documentElement.lang as Language;
const zh = lang === 'zh';
const view = document.querySelector<HTMLElement>('.browse');
const form = view?.querySelector<HTMLFormElement>('.filter-panel');
const language = document.querySelector<HTMLAnchorElement>('.language')!;
const peer = language.href;
const details = document.querySelector<HTMLElement>('.detail');
const allowed = (value: string | null): value is Section => sections.some((s) => s === value);

function linkContext() {
  if (atlasLinks(lang, peer)) return;
  if (landscapeLinks(lang, peer)) return;
  const { searchParams, hash } = new URL(location.href);
  if (document.querySelector('.run-index, .run-detail')) {
    const params = runParams(searchParams);
    const detail = document.querySelector('.run-detail');
    const original = searchParams.get('at');
    const anchor = original && /^[a-z0-9-]+$/.test(original) ? original : location.pathname.split('/').at(-2);
    const context = new URLSearchParams(params);
    if (detail && anchor && params.size) context.set('at', anchor);
    const add = detail?.querySelector<HTMLAnchorElement>('[data-add-run]');
    if (add) {
      const {ids} = selection(params,'compare',new Set(add.dataset.runs!.split(',')),3);
      const id = add.dataset.addRun!;
      const target = new URL(add.href);
      target.search = params.toString();
      const included = ids.includes(id);
      const full = ids.length >= 3;
      if (!included && !full) ids.push(id);
      target.searchParams.set('compare',ids.join(','));
      add.textContent = included ? (zh?'查看批次对比':'View comparison') :
        full ? (zh?'已选 3 个批次，前往调整':'Three selected · edit comparison') :
        (zh?'加入批次对比':'Add to comparison');
      add.href = target.href;
    }
    const translated = new URL(peer);
    translated.search = detail && original ? context.toString() : params.toString();
    translated.hash = hash;
    language.href = translated.href;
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
  const query = listParams(searchParams);
  const from = searchParams.get('from');
  const anchor = searchParams.get('at');
  const retain = details && allowed(from);
  if (retain) {
    const back = details.querySelector<HTMLAnchorElement>('.crumb')!;
    const target = new URL(href(lang, from), location.href);
    target.search = query.toString();
    if (anchor && /^[a-z0-9-]+$/.test(anchor)) {
      target.hash = 'entry-' + anchor;
      query.set('at', anchor);
    }
    query.set('from', from);
    back.href = target.href;
    back.querySelector('span')!.textContent = (zh ? '返回' : 'Back to ') + nav[from][lang];
  }
  const translated = new URL(peer);
  translated.search = query.toString();
  if (searchParams.has('feature')) translated.searchParams.set('feature', searchParams.get('feature')!);
  translated.hash = hash;
  language.href = translated.href;
  if (!view && !retain) return;
  const area = view ?? details!;
  for (const link of area.querySelectorAll<HTMLAnchorElement>(
    '.record, .event-row, .report-list a, .projects a, .source-list-link',
  )) {
    const target = new URL(link.href);
    const params = new URLSearchParams(query);
    if (view && params.size) {
      params.set('from', view.dataset.section!);
      params.set('at', link.closest<HTMLElement>('[data-entry]')!.dataset.entry!);
    }
    target.search = params.toString();
    link.href = target.href;
  }
}

const atlas = document.querySelector<HTMLElement>('.atlas');
if (atlas) setupAtlas(atlas,lang);
const landscapeFilter = document.querySelector<HTMLFormElement>('.land-filters');
if (landscapeFilter) setupLandscape(landscapeFilter, lang);
const activeLink = document.querySelector<HTMLElement>('nav a[aria-current]');
if (activeLink && activeLink.parentElement!.scrollWidth > activeLink.parentElement!.clientWidth) {
  activeLink.parentElement!.scrollLeft = activeLink.offsetLeft - activeLink.parentElement!.clientWidth / 2;
}
if (document.querySelector('.run-index, .run-detail')) setupRuns(lang);

if (view && form) {
  const entries = Array.from(view.querySelectorAll<HTMLElement>('[data-entry]'), (node) => ({
    node,
    meta: JSON.parse(node.dataset.filter!) as FilterRow,
  }));
  const empty = view.querySelector<HTMLElement>('.no-results')!;
  const results = view.querySelector<HTMLElement>('.directory')!;
  const more = form.querySelector<HTMLButtonElement>('.filter-toggle')!;
  const expand = (open: boolean) => more.setAttribute('aria-expanded', String(open));
  more.onclick = () => expand(more.getAttribute('aria-expanded') !== 'true');

  const tracks = setupTracks(form, entries.map(entry => entry.meta), () => refresh(true));

  function refresh(update: boolean) {
    const values = new URLSearchParams();
    new FormData(form!).forEach((value, key) => values.append(key, String(value)));
    const roles = values.getAll('role');
    if (roles.length) values.set('role',roles.join(','));
    const params = listParams(values);
    tracks?.(params);
    const oldest = params.get('order') === 'oldest';
    let count = 0;
    for (const { node, meta } of entries) {
      node.hidden = !matches(meta, params);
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
    empty.hidden = !!count;
    results.hidden = !count;
    form!.querySelector('[data-count]')!.textContent = zh
      ? '共 ' + count + ' 条记录'
      : count + (count === 1 ? ' result' : ' results');
    form!.querySelector<HTMLButtonElement>('.reset')!.hidden = ![...params.keys()].some(key => key !== 'view');
    const chips = form!.querySelector<HTMLElement>('.active-filters')!;
    chips.replaceChildren();
    for (const input of form!.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      '#filters select, #filters input',
    )) {
      if (!params.has(input.name) || (input instanceof HTMLSelectElement && input.selectedIndex < 0)) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      const text =
        input instanceof HTMLSelectElement
          ? input.selectedOptions[0].text
          : input.parentElement!.textContent!.trim();
      chip.textContent = text;
      chip.setAttribute('aria-label', (zh ? '移除筛选条件 ' : 'Remove filter ') + text);
      chip.onclick = () => {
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
      url.search = params.toString();
      url.hash = '';
      history.replaceState(null, '', url);
    }
    linkContext();
  }

  function restore() {
    const params = listParams(new URLSearchParams(location.search));
    for (const el of form!.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')) {
      const value = params.get(el.name) ?? (el.name==='yearBasis'?'published':'');
      if (el instanceof HTMLInputElement && ['radio', 'checkbox'].includes(el.type))
        el.checked = el.name === 'role' ? value.split(',').includes(el.value) : el.value === (el.name === 'view' && value !== 'tracks' ? '' : value);
      else {
        el.value = value;
        if (el instanceof HTMLSelectElement && el.selectedIndex < 0) el.selectedIndex = 0;
      }
    }
    refresh(false);
    const id = location.hash.slice(1);
    if (id.startsWith('entry-')) requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  form.addEventListener('input', () => refresh(true));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    refresh(true);
  });
  form.addEventListener('reset', () => {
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
  if (!landscape && !detail && !document.querySelector('.run-index')) return url.href;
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
  button.addEventListener('click', async () => {
    const label = button.querySelector('span')!;
    const address = shareAddress();
    try {
      await navigator.clipboard.writeText(address);
      label.textContent = zh ? '已复制' : 'Copied';
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        label.textContent = zh ? '复制链接' : 'Copy link';
      }, 2000);
    } catch {
      window.prompt(zh ? '复制以下链接' : 'Copy this link', address);
    }
  });
});
