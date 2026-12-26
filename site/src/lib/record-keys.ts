import type { Archive } from '../../../schemas/archive';

export const groups = ['sources','entities','events','news','tapeouts','metrics','geography'] as const;
export type Group = keyof Archive;
type Row = Archive[Group][number];
export const sourceIds = (row: Row) =>
  'sources' in row ? row.sources : 'source' in row ? [row.source] : [row.id];
