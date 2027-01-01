import {programGraph,readingPaths} from './program-graph';
import { archive } from './catalog';
import { publicRevision } from './edition';
import { programIndex, programRows, shards } from './programs';
import type { Language } from '../../../schemas/archive';

// The release renderer supplies only the current approved archive.
export const program = programIndex(archive);
export const readings=readingPaths(programGraph(program));
const cache = new Map<Language,ReturnType<typeof shards>>();
export function programChunks(lang:Language) {
  if (!cache.has(lang)) cache.set(lang,shards(programRows(program,lang),lang,publicRevision));
  return cache.get(lang)!;
}
