import { bilingualContent, trilingualContent, sourceIds } from '../../site/src/lib/record-keys';
import { answerPacket } from '../../site/src/lib/question-snapshot';
import { answerTable, firstTableEdition } from '../../site/src/lib/answer-table';
import type { SubjectRows } from '../../site/src/lib/subject-file';
import { z } from 'zod';
import { archiveSchema, type Archive } from '../../schemas/archive';
import { digest, groups, slug, snapshotSchema, trilingualSnapshotSchema, legacySnapshotSchema } from '../editorial/batch';
import type { Edition } from '../editorial/history';

export const schemaVersion = 1;

// The complete edition retains every detail. The existing question client
// only consumes parent events and should not download four copies of each talk.
export function parentAnswers(snapshot:Parameters<typeof answerPacket>[0],lang:Parameters<typeof answerPacket>[1],subjects?:SubjectRows) {
  const events = snapshot.events.map(({details: _details, ...event}) => event);
  const compact=snapshot.revision>=firstTableEdition;
  const packet=answerPacket({...snapshot, events}, lang, compact);
  if(!compact) return packet;
  if(!subjects) throw Error('Missing approved roles for the answer table');
  const roles=subjects.filter(s=>s.roles.length).map(s=>[s.id,s.roles]);
  return {...answerTable(packet,snapshot),roles};
}
export const groupSchema = archiveSchema.keyof();
export type Group = keyof Archive;
type Row = Archive[Group][number];
export type PublicData = Pick<Edition, 'data' | 'wiki' | 'legacy'> & { trilingual?: boolean };
export type Key = `${Group}/${string}`;
export const keyOf = (group: Group, id: string): Key => `${group}/${slug.parse(id)}`;

export const stamp = z.strictObject({ revision: z.int().positive(), updatedAt: z.iso.datetime({ offset: true }) });
export const wikiText = snapshotSchema.shape.wiki.valueType;
export const trilingualWikiText = trilingualSnapshotSchema.shape.wiki.valueType;
export const legacyWikiText = legacySnapshotSchema.shape.wiki.valueType;
export { sourceIds } from '../../site/src/lib/record-keys';

// Embedded disclosure, silicon and call evidence must already occur in sources
// (validateArchive). Geography.region is a code, not another archive ID.
function references(row: Row) {
  const refs: Key[] = [];
  if ('sources' in row || 'source' in row)
    for (const id of sourceIds(row)) refs.push(keyOf('sources', id));
  if ('entity' in row) {
    for (const id of [row.entity, ...(row.related ?? [])]) refs.push(keyOf('entities', id));
    for (const link of [...row.programContext??[],...(row.details??[]).flatMap(d=>d.relatedEvents??[])]) {
      const ref=keyOf('events',link.event);
      if(!refs.includes(ref))refs.push(ref);
    }
    for (const detail of row.details ?? []) {
      const ids = [...(detail.links ?? []).map(link => link.target),
        ...(detail.credits ?? []).flatMap(credit => credit.actor ? [credit.actor] : [])];
      for (const id of ids) {
        const ref = keyOf('entities', id);
        if (!refs.includes(ref)) refs.push(ref);
      }
    }
    for (const link of row.placeLinks??[]) refs.push(keyOf('geography',link.place));
    if (row.location) refs.push(keyOf('geography', row.location));
  }
  if ('events' in row) {
    // Coverage cannot introduce another source or an unlinked event.
    for(const id of row.events)refs.push(keyOf('events',id));
    for(const edge of row.coverage??[]){
      if(!row.events.includes(edge.event))throw Error('Unlinked coverage event '+edge.event);
    }
  }
  if ('shuttle' in row && row.shuttle) refs.push(keyOf('tapeouts', row.shuttle));
  if ('designLinks' in row) {
    for(const link of row.designLinks??[]){
      for(const ref of [keyOf('entities',link.project),keyOf('tapeouts',link.run)])
        if(!refs.includes(ref))refs.push(ref);
    }
  }
  if ('parent' in row && row.parent) refs.push(keyOf('tapeouts', row.parent));
  return refs;
}

export type Catalog = Map<Key, { contentHash: string; references: Key[] }>;
export function catalog({ data, wiki, legacy, trilingual }: PublicData, compareBilingual: boolean | 'trilingual' = false): Catalog {
  const result: Catalog = new Map();
  const text = legacy ? legacyWikiText : trilingual ? trilingualWikiText : wikiText;
  if (Object.keys(wiki).length !== data.entities.length) throw new Error('Wiki coverage mismatch');
  for (const group of groups) {
    for (const row of data[group]) {
      const key = keyOf(group, row.id);
      const body = group === 'entities' ? text.parse(wiki[row.id]) : null;
      if (result.has(key)) throw new Error('Repeated record ' + key);
      const payload = [group, row, body];
      result.set(key, { contentHash: digest(compareBilingual === 'trilingual' ? trilingualContent(payload) : compareBilingual ? bilingualContent(payload) : payload), references: references(row) });
    }
  }
  for (const [key, item] of result)
    for (const ref of item.references)
      if (!result.has(ref)) throw new Error('Missing ' + ref + ' referenced by ' + key);
  return result;
}

export function compare(before: Catalog, after: Catalog) {
  const added = [...after.keys()].filter((key) => !before.has(key)).sort();
  const removed = [...before.keys()].filter((key) => !after.has(key)).sort();
  const modified = [...after.keys()].filter((key) =>
    before.has(key) && before.get(key)!.contentHash !== after.get(key)!.contentHash,
  ).sort();

  // Invalidate indirect readers without counting them as rewritten facts.
  const dirty = new Set([...modified, ...removed]);
  const invalidated: Key[] = [];
  for (let previous = -1; previous !== dirty.size;) {
    previous = dirty.size;
    for (const [key, item] of after) {
      if (!before.has(key) || dirty.has(key) || !item.references.some((id) => dirty.has(id))) continue;
      dirty.add(key);
      invalidated.push(key);
    }
  }
  return { added, modified, removed, invalidated: invalidated.sort() };
}
