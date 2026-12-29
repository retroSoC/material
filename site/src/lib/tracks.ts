import { languageFromTag } from './i18n';
import { matches, type FilterRow } from './browse';

// Build context independently of the selected cell. Each input row belongs
// to one event. A topic can contribute at most once to that event's year.
export function trackCounts(rows: FilterRow[], filters: URLSearchParams) {
  const context = new URLSearchParams(filters);
  context.delete('topic');
  context.delete('year');
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (!matches(row, context)) continue;
    const facet = row.facets[0];
    for (const topic of new Set(['', ...facet.topics])) {
      const key = topic + '/' + facet.year;
      totals.set(key, (totals.get(key) ?? 0) + 1);
    }
  }
  return totals;
}

export function setupTracks(form: HTMLFormElement, rows: FilterRow[], change: () => void) {
  const panel = document.querySelector<HTMLElement>('.tracks');
  if (!panel) return;
  const lang = languageFromTag(document.documentElement.lang);
  const zh = lang !== 'en';
  const year = form.querySelector<HTMLSelectElement>('select[name=year]')!;
  const topic = form.querySelector<HTMLSelectElement>('select[name=topic]')!;
  const viewport = panel.querySelector<HTMLElement>('.track-scroll')!;
  const lines = [...viewport.querySelectorAll('tr')];
  const jump = panel.querySelector<HTMLAnchorElement>('[data-jump]')!;
  const pan = panel.querySelector<HTMLElement>('.track-pan')!;
  const steps = [...pan.querySelectorAll('button')];
  const position = () => {
    pan.hidden = viewport.scrollWidth <= viewport.clientWidth + 1;
    steps[0].disabled = viewport.scrollLeft <= 1;
    steps[1].disabled = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;
  };
  for (const button of steps) button.onclick = () => {
    viewport.scrollBy({left: Number(button.dataset.step) * Math.max(100, viewport.clientWidth - 160)});
  };
  viewport.addEventListener('scroll', position);
  new ResizeObserver(position).observe(viewport);
  viewport.onclick = e => {
    const button = (e.target as Element).closest('button');
    if (!button || button.disabled) return;
    const { cell, column, lane } = button.dataset;
    if (cell) {
      const track = button.closest('tr')!.dataset.track!;
      const clear = year.value === cell && topic.value === track;
      year.value = clear ? '' : cell;
      topic.value = clear ? '' : track;
    } else if (column) year.value = year.value === column ? '' : column;
    else if (lane) topic.value = topic.value === lane ? '' : lane;
    change();
  };

  // A keyboard user can move along an axis without tabbing through every count.
  viewport.addEventListener('keydown', event => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const cell = event.target.closest('td, th') as HTMLTableCellElement | null;
    if (!cell) return;
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
    if (!dx && !dy) return;
    event.preventDefault();
    let y = lines.indexOf(cell.parentElement as HTMLTableRowElement);
    let x = cell.cellIndex;
    while (lines[y += dy]?.cells[x += dx]) {
      const next = lines[y].cells[x].querySelector<HTMLButtonElement>('button:enabled');
      if (next) { next.focus(); break; }
    }
  });

  let previousOrder: boolean | undefined;
  return (params: URLSearchParams) => {
    const opening = panel.hidden;
    panel.hidden = params.get('view') !== 'tracks';
    if (panel.hidden) return;
    const oldest = params.get('order') === 'oldest';
    if (oldest !== previousOrder) {
      for (const line of lines) {
        const cells = [...line.querySelectorAll<HTMLElement>('[data-period-key]')];
        cells.sort((a,b) => (oldest ? 1 : -1) * a.dataset.periodKey!.localeCompare(b.dataset.periodKey!));
        line.append(...cells);
      }
      viewport.scrollLeft = 0;
      previousOrder = oldest;
    }
    const totals = trackCounts(rows, params);
    for (const column of viewport.querySelectorAll<HTMLButtonElement>('[data-column]')) {
      column.setAttribute('aria-pressed', String(column.dataset.column === year.value));
    }
    for (const line of lines.slice(1)) {
      const key = line.dataset.track!;
      const lane = line.querySelector('th button');
      lane?.setAttribute('aria-pressed',String(key === topic.value));
      const name = line.cells[0].textContent!.trim();
      for (const button of line.querySelectorAll<HTMLButtonElement>('[data-cell]')) {
        const value = button.dataset.cell!;
        const count = totals.get(key + '/' + value) ?? 0;
        button.textContent = count ? String(count) : '·';
        button.disabled = !count;
        button.dataset.level = String(!count ? 0 : count < 4 ? 1 : count < 10 ? 2 : count < 20 ? 3 : count < 40 ? 4 : 5);
        button.setAttribute('aria-pressed', String(value === year.value && key === topic.value));
        button.setAttribute('aria-label', name + ' · ' + value + ' · ' + count + (lang === 'ja' ? '件' : zh ? (lang === 'zh-tw' ? ' 個事件' : ' 个事件') : count===1?' event':' events'));
      }
    }
    const count = rows.filter(row => matches(row, params)).length;
    jump.hidden = !count;
    jump.textContent = lang === 'ja' ? count+'件の出来事を見る ↓' : zh ? (lang === 'zh-tw' ? '檢視 ' : '查看 ')+count+(lang === 'zh-tw' ? ' 個事件 ↓' : ' 个事件 ↓') : 'View '+count+(count === 1 ? ' event ↓' : ' events ↓');
    if (opening && year.value) {
      const header = viewport.querySelector<HTMLElement>('button[data-column][aria-pressed=true]');
      if (header) viewport.scrollLeft = header.getBoundingClientRect().left - viewport.getBoundingClientRect().left - lines[0].cells[0].offsetWidth;
    }
    position();
  };
}
