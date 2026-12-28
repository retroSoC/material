import { selection } from './selections';

export const comparisonKey = 'compareProjects';
export const comparisonAnchor = 'project-compare';
export const projectLimit = 3;

// Keep malformed input intact across filters and language changes. A displayed
// subset is only a suggestion until the reader explicitly accepts the edit.
export function retainProjectComparison(target: URLSearchParams, input: URLSearchParams) {
  for (const value of input.getAll(comparisonKey)) target.append(comparisonKey, value);
}

export function projectSelection(params: URLSearchParams, available: ReadonlySet<string>) {
  const { ids, duplicate, unavailable, excess } = selection(params, comparisonKey, available, projectLimit);
  const repeated = params.getAll(comparisonKey).length > 1;
  const invalid = repeated || duplicate || unavailable || excess;
  return { ids, duplicate, unavailable, excess, repeated, invalid, ready: !invalid && ids.length >= 2 };
}
