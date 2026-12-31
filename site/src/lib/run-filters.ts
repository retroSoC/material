import {retainDesignFilters} from './design-params';
import type { Language } from '../../../schemas/archive';
import { changeSelection, selection, retainSelection } from './selections';
import { fold } from './browse';
import { displayState, runLabels } from './shuttles';

const fields = ['year','platform','process','status','q'] as const;

export function runParams(search: URLSearchParams) {
  const query = new URLSearchParams();
  for (const key of fields) {
    const value = search.get(key)?.trim();
    if (value) query.set(key, value.slice(0, 80));
  }
  retainSelection(query, 'compare', search);
  retainDesignFilters(query,search);
  return query;
}

export function setupRuns(lang: Language) {
  const form = document.querySelector<HTMLFormElement>('.run-select');
  const lines = [...document.querySelectorAll<HTMLAnchorElement>('.run-line')];
  const empty = document.querySelector<HTMLElement>('.run-empty');
  const choices=[...document.querySelectorAll<HTMLInputElement>('[data-compare-run]')];
  const available=new Set(choices.map(input=>input.dataset.compareRun!));
  for (const input of choices) input.onchange=()=>{
    const params=runParams(new URLSearchParams(location.search));
    const {ids}=selection(params,'compare',available,3);
    const id=input.dataset.compareRun!;
    const next=input.checked ? [...ids,id] : ids.filter(item=>item!==id);
    changeSelection('compare',next.slice(0,3),params);
  };
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-run-status]')];
  const status = form?.querySelector<HTMLSelectElement>('[name=status]');
  for (const tab of tabs) tab.onclick=()=>{
    if (!status) return;
    status.value=tab.dataset.runStatus!;
    refresh(true);
  };
  const zh = lang !== 'en';
  function refresh(update = false) {
    const today = new Date().toISOString().slice(0,10);
    for (const badge of document.querySelectorAll<HTMLElement>('.run-state[data-status="open"]')) {
      const state = displayState('open',badge.dataset.opens!,badge.dataset.until!,today);
      badge.dataset.state = state;
      badge.textContent = runLabels[state][lang];
    }
    if (!form || !empty) return;
    for (const tab of tabs) {
      tab.setAttribute('aria-pressed',String(tab.dataset.runStatus===status?.value));
      if (tab.dataset.runStatus==='open') {
        const open=lines.filter(row=>row.querySelector('[data-state="open"], [data-state="deadline"]'));
        tab.querySelector('b')!.textContent=String(open.length);
      }
    }
    const values = new URLSearchParams();
    new FormData(form).forEach((v,k) => values.set(k,String(v)));
    const params = runParams(values);
    retainSelection(params,'compare');
    retainDesignFilters(params,new URLSearchParams(location.search));
    const {ids}=selection(params,'compare',available,3);
    for(const input of choices){
      input.checked=ids.includes(input.dataset.compareRun!);
      input.disabled=!input.checked && ids.length===3;
    }
    const words = fold(params.get('q') ?? '').split(/\s+/);
    let count = 0;
    for (const line of lines) {
      const state = line.querySelector<HTMLElement>('.run-state')!.dataset.state;
      const target = new URL(line.href);
      target.search = params.toString();
      line.href = target.href;
      line.hidden = !fields.every(key => {
        const value = params.get(key);
        if (!value) return true;
        if (key === 'q') return words.every(word => fold(line.dataset.q!).includes(word));
        if (key === 'year') return line.dataset.year!.split(' ').includes(value);
        if (key === 'status') return value === state || (value === 'open' && state === 'deadline');
        return value === line.dataset[key];
      });
      if (!line.hidden) count++;
    }
    empty.hidden = count !== 0;
    document.querySelector<HTMLElement>('.run-list')!.hidden = !count;
    document.querySelector<HTMLElement>('[data-run-count]')!.textContent =
      lang === 'ja' ? '全'+count+'件' : zh ? '共 '+count+(lang === 'zh-tw' ? ' 筆紀錄' : ' 条记录') : count+(count===1?' record':' records');
    if (update) {
      const url = new URL(location.href);
      url.search = params.toString();
      url.hash = '';
      history.replaceState(null,'',url);
      window.dispatchEvent(new Event('archivechange'));
    }
  }
  function restore() {
    const query = runParams(new URLSearchParams(location.search));
    for (const field of form?.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input, select') ?? []) {
      field.value = query.get(field.name) ?? '';
      if (field instanceof HTMLSelectElement && field.selectedIndex < 0) field.selectedIndex = 0;
    }
    refresh();
  }
  form?.addEventListener('input',()=>refresh(true));
  form?.addEventListener('submit',e=>{e.preventDefault();refresh(true)});
  // A native reset can run microtasks before the controls regain their defaults.
  form?.addEventListener('reset', () => window.setTimeout(() => refresh(true), 0));
  empty?.querySelector('button')?.addEventListener('click',()=>{
    form?.reset();
    form?.querySelector('input')?.focus();
  });
  window.addEventListener('archivechange',()=>refresh());
  window.addEventListener('pageshow',restore);
  window.addEventListener('popstate',restore);
  document.addEventListener('visibilitychange',()=>refresh());
  restore();
  if (form && location.hash.startsWith('#run-')) {
    const link = document.getElementById(location.hash.slice(1));
    if (link && !link.hidden) requestAnimationFrame(() => link.focus());
  }
}
