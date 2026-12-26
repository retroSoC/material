import { queries } from '../../site/src/lib/relations';
import { trace } from '../../site/src/lib/trace';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { archiveSchema, type Archive, type Language, type Milestone } from '../../schemas/archive';
import { groups, hash, slug } from '../editorial/batch';
import { groupSchema, keyOf, sourceIds, type Group } from '../dataset/contract';
import { fingerprint } from '../dataset/files';
import { openDataset } from '../dataset/reader';

type Row = Archive[Group][number];
export type Entry = { group: Group; row: Row };
export const filters = {
  project: slug.optional(), year: z.string().regex(/^\d{4}$/).optional(),
  region: slug.optional(), status: archiveSchema.shape.tapeouts.element.shape.status.optional(),
  source: slug.optional(),
};
const filterSchema = z.strictObject(filters);
export type Filters = z.infer<typeof filterSchema>;
export const anchor = z.strictObject({ revision: z.int().positive(), sha256: hash });

// The digest is pinned by the operator, outside the package. Never accept paths,
// replacement digests or URLs from an MCP call.
export function library(api: string, pin: z.infer<typeof anchor>) {
  const { revision, sha256 } = anchor.parse(pin);
  function check(requested = revision) {
    if (requested !== revision) throw new Error('Unavailable revision. Session pinned to v' + revision);
    if (fingerprint(readFileSync(join(api, 'editions.json'))).sha256 !== sha256)
      throw new Error('Edition changed. Recheck the release and restart.');
  }
  check();
  const reader = openDataset(api, revision);
  const data = reader.snapshot();
  const query = queries(reader.relationshipIndex());
  const delta = revision > 1 ? reader.changes() : undefined;
  check();
  const entries = new Map<string, Entry>();
  for (const group of groups) for (const row of data[group]) entries.set(row.id, { group, row });
  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const events = new Map(data.events.map((e) => [e.id, e]));
  const runs = new Map(data.tapeouts.map((t) => [t.id, t]));
  const places = new Map(data.geography.map((g) => [g.id, g]));

  function lookup(id: string, group?: Group) {
    const entry = entries.get(id);
    if (!entry || (group && group !== entry.group)) throw new Error('Record unavailable in this edition');
    return entry;
  }
  function evidence(id: string, lang: Language) {
    return sourceIds(lookup(id).row).map((ref) => {
      const s = sources.get(ref)!;
      return { id: ref, title: s.name[lang], author: s.author, url: s.url, grade: s.grade,
        published: s.published, consulted: s.consulted, lines: s.lines };
    });
  }
  function record(id: string, group?: Group) {
    const entry = lookup(id, group);
    return { group: entry.group, record: entry.row, batch: data.versions[id],
      wiki: entry.group === 'entities' ? data.wiki[id] : undefined };
  }
  function compare(from: number, to: number, limit: number, offset: number) {
    if (!delta || from !== delta.from || to !== revision)
      throw new Error('Only the current adjacent change set is available');
    const kinds = ['added', 'modified', 'removed', 'invalidated'] as const;
    const rows = kinds.flatMap((kind) => delta[kind].map((key) => {
      const [group, id, extra] = key.split('/');
      if (extra !== undefined || keyOf(groupSchema.parse(group), id) !== key ||
          (kind === 'removed' ? entries.has(id) : entries.get(id)?.group !== group))
        throw new Error('Invalid change reference');
      return { kind, key };
    }));
    return { from, to, counts: Object.fromEntries(kinds.map((k) => [k, delta[k].length])),
      total: rows.length, items: rows.slice(offset, offset + limit) };
  }
  const region = (e: Milestone) => (e.location && places.get(e.location)?.region) || 'unknown';
  function matches({ row }: Entry, f: Filters) {
    if (f.source && !sourceIds(row).includes(f.source)) return false;
    if (!f.year && !f.region && !f.project && !f.status) return true;
    if (!f.year && !f.region && !f.project && f.status) {
      if ('status' in row) return row.status === f.status;
      if ('measure' in row) return runs.get(row.shuttle)?.status === f.status;
    }
    if ('aliases' in row) return row.id === f.project && !f.year && !f.region && !f.status;
    const associated = 'on' in row ? [row] : 'events' in row ? row.events.map((id) => events.get(id)!) : [];
    return associated.some((e) =>
      (!f.year || e.on.startsWith(f.year)) && (!f.region || region(e) === f.region) &&
      (!f.project || e.entity === f.project || e.related?.includes(f.project)) &&
      (!f.status || (e.shuttle && runs.get(e.shuttle)?.status === f.status)));
  }
  const trail = (ids:string[],lang:Language)=>trace(data,ids,lang,delta);
  return { revision, data, entries, events, runs, region, check, record, evidence, compare, matches, trail, ...query };
}
export type Library = ReturnType<typeof library>;
