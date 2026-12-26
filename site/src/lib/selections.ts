export function selection(params: URLSearchParams, key: string, available: ReadonlySet<string>, max = Infinity) {
  const ids: string[] = [];
  let duplicate = false, unavailable = false, excess = false;
  for (const raw of params.getAll(key)) for (const id of raw.split(',')) {
    if (!available.has(id)) unavailable = true;
    else if (ids.includes(id)) duplicate = true;
    else if (ids.length >= max) excess = true;
    else ids.push(id);
  }
  return { ids, duplicate, unavailable, excess };
}

// Keep comparison and directory filters independent. Preserve even an obsolete
// selection across locales so the same warning is visible after translation.
export function retainSelection(params: URLSearchParams, key: string, from = new URLSearchParams(location.search)) {
  if (from.has(key)) params.set(key, from.getAll(key).join(','));
}

export function changeSelection(key: string, ids: string[], filters: URLSearchParams) {
  const url = new URL(location.href);
  url.hash = '';
  url.search = filters.toString();
  if (ids.length) url.searchParams.set(key, ids.join(','));
  else url.searchParams.delete(key);
  history.pushState(null, '', url);
  window.dispatchEvent(new Event('archivechange'));
}
