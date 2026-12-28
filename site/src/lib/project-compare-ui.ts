import { href, languageFromTag } from './i18n';
import {
  comparisonAnchor, comparisonKey, projectLimit, projectSelection, retainProjectComparison,
} from './project-comparison';

export function setupProjectCompare(panel: HTMLElement) {
  const lang = languageFromTag(document.documentElement.lang);
  const origin = panel.dataset.origin!;
  const templates = new Map(
    [...panel.querySelectorAll<HTMLTemplateElement>('template[data-compare-template]')]
      .map(item => [item.dataset.compareTemplate!, item.content] as const),
  );
  const available = new Set(templates.keys());
  const picker = panel.querySelector<HTMLSelectElement>('[data-add-project]')!;
  const count = panel.querySelector<HTMLElement>('[data-compare-count]')!;
  const picks = panel.querySelector<HTMLElement>('[data-selected-projects]')!;
  const clear = panel.querySelector<HTMLButtonElement>('[data-clear-projects]')!;
  const confirm = panel.querySelector<HTMLButtonElement>('[data-confirm-projects]')!;
  const share = panel.querySelector<HTMLButtonElement>('[data-share-projects]')!;
  const follow = panel.querySelector<HTMLAnchorElement>('[data-follow-projects]')!;
  const directoryShare = document.querySelector<HTMLButtonElement>('.land-share,.browse-actions [data-share]');
  const inputs = [...document.querySelectorAll<HTMLInputElement>('input[data-compare-project]')];
  const results = panel.querySelector<HTMLElement>('[data-project-results]')!;
  const fields = [...results.querySelectorAll<HTMLElement>('[data-project-field]')];
  const other = href(lang, origin === 'wiki' ? 'landscape' : 'wiki');
  const switcher = [...document.querySelectorAll<HTMLAnchorElement>('#navigation a')]
    .find(link => link.pathname === other);
  let lastSelection = '';

  // Only copy server-rendered evidence for the selected projects. User-supplied
  // IDs are matched against this edition, never used to build HTML or selectors.
  function render(ids: string[], ready: boolean) {
    picks.replaceChildren();
    for (const field of fields) field.querySelectorAll('dd').forEach(cell => cell.remove());
    for (const id of ids) {
      const row = templates.get(id)!;
      picks.append(row.querySelector('button')!.cloneNode(true));
      if (!ready) continue;
      const title = row.querySelector('[data-piece=name] a')!.textContent!;
      for (const field of fields) {
        const key = field.dataset.projectField!;
        const cell = document.createElement('dd');
        cell.dataset.projectColumn = id;
        if (key !== 'name') {
          const label = document.createElement('span');
          label.className = 'pc-column-label';
          label.textContent = title;
          cell.append(label);
        }
        cell.append(row.querySelector('[data-piece="'+key+'"]')!.cloneNode(true));
        field.append(cell);
      }
    }
  }

  function sync() {
    const params = new URLSearchParams(location.search);
    const state = projectSelection(params, available);
    const { ids, ready, invalid } = state;
    const full = ids.length === projectLimit;
    const signature = JSON.stringify(params.getAll(comparisonKey));
    if (signature !== lastSelection) {
      render(ids, ready);
      lastSelection = signature;
    }
    panel.dataset.picked = String(ids.length);
    panel.toggleAttribute('data-invalid', invalid);
    panel.querySelector<HTMLElement>('.pc-alert')!.hidden = !invalid;
    for (const key of ['unavailable', 'duplicate', 'excess', 'repeated'] as const) {
      panel.querySelector<HTMLElement>('[data-warning="'+key+'"]')!.hidden = !state[key];
    }
    panel.querySelector<HTMLElement>('[data-one-project]')!.hidden = invalid || ids.length !== 1;
    count.textContent = ids.length + ' / ' + projectLimit;
    picker.disabled = invalid || full;
    picker.value = '';
    for (const option of picker.options) option.disabled = !option.value || ids.includes(option.value);
    for (const input of inputs) {
      input.checked = ids.includes(input.dataset.compareProject!);
      input.disabled = invalid || (!input.checked && full);
      input.closest('.project-pick')!.querySelector('a')!.hidden = !input.checked;
    }
    picks.parentElement!.hidden = !ids.length;
    clear.hidden = !params.has(comparisonKey);
    confirm.hidden = !invalid || !ids.length;
    results.hidden = !ready;
    share.hidden = share.disabled = !ready;
    if (directoryShare) directoryShare.hidden = invalid;
    follow.hidden = !ready;
    if (ready) follow.href = href(lang,'resources') + '?' + comparisonKey + '=' + ids.join(',') + '#following';
    else follow.removeAttribute('href');

    // Menu switches carry only the comparison. Detail links also retain the
    // originating directory's filters for their back link and language picker.
    if (switcher) {
      const cross = new URL(other, location.href);
      retainProjectComparison(cross.searchParams, params);
      if (cross.search) cross.hash = comparisonAnchor;
      switcher.href = cross.href;
    }
    if (ready) {
      params.set('from',origin);
      params.set('at',comparisonAnchor);
      for (const link of results.querySelectorAll<HTMLAnchorElement>('a[data-compare-context]')) {
        const target = new URL(link.href);
        target.search = params.toString();
        link.href = target.href;
      }
    }
  }

  function edit(ids: string[], card?: HTMLInputElement) {
    const url = new URL(location.href);
    url.searchParams.delete(comparisonKey);
    if (ids.length) url.searchParams.set(comparisonKey,ids.join(','));
    history.pushState(null,'',url);
    window.dispatchEvent(new Event('archivechange'));
    // Inserting the comparison above the directory must not lose the reader's
    // position on a small screen or strand focus on a disabled control.
    if (card) card.scrollIntoView({ block:'nearest' });
    else (picker.disabled ? picks.querySelector('button')! : picker).focus();
  }
  const current = () => projectSelection(new URLSearchParams(location.search),available).ids;
  picker.addEventListener('change', () => {
    if (picker.value) edit([...current(),picker.value]);
  });
  for (const input of inputs) input.addEventListener('change', () => {
    const id = input.dataset.compareProject!;
    edit(input.checked ? [...current(),id] : current().filter(key => key !== id), input);
  });
  picks.addEventListener('click', event => {
    const id = (event.target as Element).closest('button')?.dataset.removeProject;
    if (id) edit(current().filter(key => key !== id));
  });
  confirm.addEventListener('click', () => edit(current()));
  clear.addEventListener('click', () => edit([]));
  for (const event of ['pageshow','popstate','archivechange']) window.addEventListener(event,sync);
  sync();
  if (location.hash === '#' + comparisonAnchor) {
    requestAnimationFrame(() => {
      panel.focus({ preventScroll:true });
      panel.scrollIntoView({ block:'start' });
    });
  }
}
