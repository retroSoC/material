import {firstNewsIndex,reportIndex} from '../../site/src/lib/report-index';
import {approvedIssues} from '../../site/src/lib/insights';
import {designDirectory} from '../../site/src/lib/design-records';
import {parentAnswers} from './contract';
import {languages as locales} from '../../schemas/archive';
import {projectRows} from '../../site/src/lib/project-index';
import {unpackQuestions} from '../../site/src/lib/question-snapshot';
import { locationRows } from '../../site/src/lib/places';
import {readSubjects} from '../../site/src/lib/subject-file';
import { readKits } from '../../site/src/lib/kits';
import { relations } from '../../site/src/lib/relations';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { archiveSchema, legacyArchiveSchema, trilingualArchiveSchema } from '../../schemas/archive';
import { datasetLanguages, legacyLanguages, trilingualLanguages } from '../../site/src/lib/record-keys';
import { digest, groups, hash, slug } from '../editorial/batch';
import { validateArchive } from '../archive';
import { catalog, groupSchema, keyOf, schemaVersion, sourceIds, stamp, wikiText, legacyWikiText, trilingualWikiText, type Group } from './contract';
import { bucketPath, fingerprint } from './files';

const fileInfo = z.strictObject({ bytes: z.int().positive(), sha256: hash });
type Info = z.infer<typeof fileInfo>;
const version = z.int().positive();
const header = z.object({ schemaVersion: z.literal(schemaVersion), revision: version });
const editionHeader = header.extend({ format: z.string().optional(), languages: z.array(z.string()).optional() });
const rootSchema = editionHeader.extend({
  manifest: fileInfo, available: z.tuple([version]),
  superseded: z.strictObject({ first: z.literal(1), last: version, replacement: version }).nullable(),
}).strict();
const manifestSchema = editionHeader.extend({
  updatedAt: stamp.shape.updatedAt,
  counts: z.record(groupSchema, z.int().nonnegative()), total: z.int().nonnegative(),
  contentHash: hash, files: z.record(z.string(), fileInfo),
}).strict();
const count = z.int().nonnegative();
const archiveFields = {
  ...stamp.shape, totals: z.strictObject({ pages: count, entities: count, events: count, news: count }),
  versions: z.record(slug, stamp),
};
const archive = archiveSchema.extend({ ...archiveFields, wiki: z.record(slug, wikiText) });
const threeArchive = trilingualArchiveSchema.extend({ ...archiveFields, wiki: z.record(slug, trilingualWikiText) });
const oldArchive = legacyArchiveSchema.extend({ ...archiveFields, wiki: z.record(slug, legacyWikiText) });
const bucketSchema = header.extend({ records: z.record(z.string(), fileInfo) });
const recordHeader = header.extend({
  group: groupSchema, record: z.unknown(), batch: stamp, contentHash: hash,
  sourceIds: z.array(slug), references: z.array(z.string()),
}).strict();
const oldPages = z.strictObject({ zh: z.string(), en: z.string() });
const oldRecord = recordHeader.extend({ pages: oldPages, wiki: legacyWikiText.optional() });
const threePages = oldPages.extend({ 'zh-tw': z.string() });
const threeRecord = recordHeader.extend({ pages: threePages, wiki: trilingualWikiText.optional() });
const recordSchema = recordHeader.extend({ pages: threePages.extend({ ja: z.string() }), wiki: wikiText.optional() });

// The caller supplies a trusted current revision. Never derive a filesystem path
// from a link in the downloaded manifest, or fall back to an old snapshot.
export function openDataset(api: string, expected: number) {
  const reads = new Map<string, number>();
  const cache = new Map<string, unknown>();
  const catalogs = new Map<string, Record<string, Info>>();
  function read(path: string, info?: Info): unknown {
    if (cache.has(path)) return cache.get(path);
    const bytes = readFileSync(join(api, path));
    reads.set(path, bytes.length);
    if (info && (bytes.length !== info.bytes || fingerprint(bytes).sha256 !== info.sha256))
      throw new Error('Integrity mismatch: ' + path);
    const value: unknown = JSON.parse(bytes.toString('utf8'));
    cache.set(path, value);
    return value;
  }
  const root = rootSchema.parse(read('editions.json'));
  const revision = version.parse(expected);
  if (root.revision !== revision || root.available[0] !== revision)
    throw new Error('Stale or unavailable edition. Current catalog reports v' + root.revision);
  if (revision === 1 ? root.superseded !== null :
      root.superseded?.last !== revision - 1 || root.superseded.replacement !== revision)
    throw new Error('Invalid superseded range');
  const prefix = 'editions/' + revision + '/';
  const manifest = manifestSchema.parse(read(prefix + 'manifest.json', root.manifest));
  if (manifest.revision !== revision) throw new Error('Mixed edition manifest');
  const languages = datasetLanguages(root);
  if (datasetLanguages(manifest) !== languages) throw Error('Mixed edition language formats');
  const legacy = languages === legacyLanguages;
  const trilingual = languages === trilingualLanguages;
  if (groups.reduce((sum, group) => sum + manifest.counts[group], 0) !== manifest.total)
    throw new Error('Inconsistent edition total');
  function checked(path: string, info?: Info) {
    if (!info) throw new Error('Unavailable in v' + revision + ': ' + path);
    const value = read(path, info);
    if (header.parse(value).revision !== revision) throw new Error('Mixed edition: ' + path);
    return value;
  }
  function get(group: Group, id: string) {
    const key = keyOf(groupSchema.parse(group), id);
    const path = bucketPath(key);
    if (!catalogs.has(path))
      catalogs.set(path, bucketSchema.parse(checked(path, manifest.files[path])).records);
    const item = (legacy ? oldRecord : trilingual ? threeRecord : recordSchema).parse(
      checked('records/' + key + '.json', catalogs.get(path)![key]),
    ) as z.infer<typeof recordSchema>;
    const record = (legacy ? legacyArchiveSchema : trilingual ? trilingualArchiveSchema : archiveSchema).shape[group].element.parse(item.record);
    if (record.id !== id || item.group !== group || item.batch.revision > revision ||
        (group === 'entities') !== !!item.wiki ||
        digest([group, record, item.wiki ?? null]) !== item.contentHash ||
        digest(sourceIds(record)) !== digest(item.sourceIds))
      throw new Error('Invalid record: ' + key);
    return { ...item, record };
  }
  function events(year?: string, region?: string) {
    const ids = (path: string) => header.extend({ events: z.array(slug) })
      .parse(checked(path, manifest.files[path])).events;
    if (!year && !region) throw new Error('Choose a year or region');
    const byYear = year ? ids('years/' + z.string().regex(/^\d{4}$/).parse(year) + '.json') : undefined;
    if (!region) return byYear!;
    const byRegion = ids('regions/' + slug.parse(region) + '.json');
    if (!byYear) return byRegion;
    const matches = new Set(byRegion);
    return byYear.filter((id) => matches.has(id));
  }
  function snapshot() {
    const path = prefix + 'archive.json';
    if (!manifest.files[path]) throw new Error('Missing snapshot');
    // The public language list is validated before choosing a schema. Legacy
    // readers must never invent the missing third text or accept a mixed file.
    const snapshot = (legacy ? oldArchive : trilingual ? threeArchive : archive).parse(read(path, manifest.files[path])) as z.infer<typeof archive>;
    const { wiki, versions, totals, updatedAt, revision: number, ...rows } = snapshot;
    if (number !== revision || updatedAt !== manifest.updatedAt)
      throw new Error('Mixed edition snapshot');
    const data = validateArchive(rows, legacy, trilingual);
    const entries = catalog({ data, wiki, legacy, trilingual });
    if (data.sources.some((s) => s.verification !== 'checked') ||
        groups.some((g) => data[g].length !== manifest.counts[g] || data[g].some(({ id }) =>
          !Object.hasOwn(versions, id) || versions[id].revision > revision)) ||
        Object.keys(versions).length !== manifest.total ||
        (['events', 'news', 'entities'] as const).some((g) => totals[g] !== data[g].length) ||
        digest(Object.fromEntries([...entries].map(([key, row]) => [key, row.contentHash]))) !== manifest.contentHash)
      throw new Error('Invalid edition snapshot contents');
    return snapshot;
  }
  function changes() {
    const path = 'changes/' + (revision - 1) + '-' + revision + '.json';
    const keys = z.array(z.string());
    return header.extend({
      from: z.literal(revision - 1), added: keys, modified: keys, removed: keys, invalidated: keys,
    }).parse(checked(path, manifest.files[path]));
  }
  function relationshipIndex() {
    const path = prefix + 'relations.json';
    const expected = relations(snapshot(),revision);
    // Pre-extension v1 packages have no relation index. Rebuild from the
    // verified snapshot only when the manifest never advertised this file.
    if (Object.hasOwn(manifest.files,path)) {
      const value = checked(path,manifest.files[path]);
      if (digest(value)!==digest({schemaVersion,...expected})) throw Error('Inconsistent relation index');
    }
    return expected;
  }
  function configurationIndex() {
    const path=prefix+'kits.json';
    return Object.hasOwn(manifest.files,path)
      ? readKits(snapshot(),revision,checked(path,manifest.files[path])) : [];
  }
  function subjects() {
    const path=prefix+'subjects.json';
    return Object.hasOwn(manifest.files,path)
      ? readSubjects(snapshot(),revision,checked(path,manifest.files[path])) : undefined;
  }
  function newsIndex(){
    if(revision<firstNewsIndex)return undefined;
    const path=prefix+'news-index.json';
    const packet=checked(path,manifest.files[path]);
    const data=snapshot();
    const {issues}=z.object({issues:z.array(z.unknown())}).parse(packet);
    const verified={...reportIndex(data),issues:approvedIssues(data,JSON.stringify(issues))};
    if(digest(packet)!==digest({schemaVersion,revision,...verified}))throw Error('Inconsistent news evidence');
    return verified;
  }
  function designs(){
    if(revision<109)return undefined;
    const path=prefix+'designs.json';
    const expected=designDirectory(snapshot());
    if(digest(checked(path,manifest.files[path]))!==digest({schemaVersion,revision,...expected}))
      throw Error('Inconsistent design evidence');
    return expected;
  }
  function verifyAnswers(){
    snapshot();
    // Preserve the signed order of the source columns when reconstructing the packet.
    const pathToArchive=prefix+'archive.json';
    const data=read(pathToArchive,manifest.files[pathToArchive]) as z.infer<typeof archive>;
    const subjectData=subjects();
    for(const lang of locales){
      const path=prefix+'answers-'+lang+'.json';
      const originalHash=manifest.files[prefix+'archive.json'].sha256;
      const file=checked(path,manifest.files[path]);
      if(digest(file)!==digest({schemaVersion,revision,lang,archive:originalHash,...parentAnswers(data,lang,subjectData)}))
        throw Error('Inconsistent answer packet');
    }
  }
  function projectIndex() {
    if(revision<102)return undefined;
    const path=prefix+'projects.json';
    const projects=projectRows(snapshot());
    if(digest(checked(path,manifest.files[path]))!==digest({schemaVersion,revision,projects}))
      throw Error('Inconsistent project evidence');
    return projects;
  }
  function questions(){
    if(revision<102)return snapshot();
    const path=prefix+'questions.json';
    const value=unpackQuestions(checked(path,manifest.files[path]));
    if(fingerprint(JSON.stringify(value)+'\n').sha256!==manifest.files[prefix+'archive.json']?.sha256)
      throw Error('Inconsistent question data');
    return value;
  }
  function locations() {
    const path=prefix+'locations.json';
    const expected=locationRows(snapshot());
    if(revision<95 && !Object.hasOwn(manifest.files,path))return expected;
    const value=checked(path,manifest.files[path]);
    if(digest(value)!==digest({schemaVersion,revision,events:expected})) throw Error('Invalid location index');
    return expected;
  }
  return { languages, manifest, get, events, locations, designs, newsIndex, verifyAnswers, projectIndex, questions, snapshot, changes, reads, relationshipIndex, configurationIndex, subjects };
}
