import type { Archive, Language } from '../../../schemas/archive';

export const groups = ['sources','entities','events','news','tapeouts','metrics','geography'] as const;
export type Group = keyof Archive;
export const sourceIds = (row: { id: string; sources?: string[]; source?: string }) =>
  row.sources ?? [row.source ?? row.id];

// Historical v1 roots did not carry a format marker. Never infer that format
// from a missing translation, or accept an unmarked post-migration package.
export const legacyLanguages = ['zh', 'en'] as const;
export const lastBilingualRevision = 97;
export const lastTrilingualRevision = 105;
export const trilingualLanguages = ['zh', 'zh-tw', 'en'] as const;
export const datasetFormat = 'quadrilingual';
export const currentLanguages = [...trilingualLanguages, 'ja'] as const satisfies readonly Language[];

export function editionLanguages(edition: {legacy: boolean; trilingual?: boolean}): readonly Language[] {
  return edition.legacy ? legacyLanguages : edition.trilingual ? trilingualLanguages : currentLanguages;
}

export function datasetLanguages(meta: {revision:number; format?:unknown; languages?:unknown}): readonly Language[] {
  const { revision, format, languages } = meta;
  if (format === datasetFormat && Array.isArray(languages) && languages.length === currentLanguages.length &&
      currentLanguages.every((lang, i) => languages[i] === lang)) return currentLanguages;
  if (format === 'trilingual' && Number.isSafeInteger(revision) && revision > lastBilingualRevision &&
      revision <= lastTrilingualRevision && Array.isArray(languages) && languages.length === trilingualLanguages.length &&
      trilingualLanguages.every((lang, i) => languages[i] === lang)) return trilingualLanguages;
  if (!Object.hasOwn(meta, 'format') && !Object.hasOwn(meta, 'languages') &&
      Number.isSafeInteger(revision) && revision > 0 && revision <= lastBilingualRevision) return legacyLanguages;
  throw Error('Invalid dataset language format. Refresh the entire edition.');
}

// Project only a record (or its localized body) for comparison at the language
// boundary. Keep the original key order for existing browser notification hashes.
export function bilingualContent(value: unknown): unknown {
  return previousContent(value, true);
}

export function trilingualContent(value: unknown): unknown {
  return previousContent(value, false);
}

function previousContent(value: unknown, bilingual: boolean) {
  return JSON.parse(JSON.stringify(value, function (key, item) {
    return (key === 'ja' || (bilingual && key === 'zh-tw')) && Object.hasOwn(this, 'zh') && Object.hasOwn(this, 'en') ? undefined : item;
  }));
}
