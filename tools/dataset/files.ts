import {firstNewsIndex,reportIndex} from '../../site/src/lib/report-index';
import type {Issue} from '../../site/src/lib/insights';
import {designDirectory} from '../../site/src/lib/design-records';
import {parentAnswers} from './contract';
import {projectRows} from '../../site/src/lib/project-index';
import {packQuestions} from '../../site/src/lib/question-snapshot';
import { eventRegions, locationRows, placeIndex } from '../../site/src/lib/places';
import { bilingualContent, trilingualContent, datasetFormat, editionLanguages } from '../../site/src/lib/record-keys';
import { subjectRows } from '../../site/src/lib/subject-file';
import { kitIndex, profilesFor } from '../../site/src/lib/profiles';
import { relations } from '../../site/src/lib/relations';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { type Archive } from '../../schemas/archive';
import { digest, groups, slug } from '../editorial/batch';
import { stamps, write } from '../editorial/distribution';
import type { Entry } from '../editorial/history';
import { keyOf, schemaVersion, sourceIds, type Group, type Key } from './contract';
import type { Replay } from './replay';

export const fingerprint = (bytes: string | Buffer) => ({
  bytes: Buffer.byteLength(bytes),
  sha256: createHash('sha256').update(bytes).digest('hex'),
});
type FileInfo = ReturnType<typeof fingerprint>;
export const bucketPath = (key: Key) => 'catalog/' + digest(key)[0] + '.json';

function pages(base: string, group: Group, id: string, locales: readonly string[]) {
  const path = {
    entities: 'wiki/' + id, events: 'events/' + id, news: 'news/' + id,
    tapeouts: 'tapeouts/' + id, sources: 'sources', geography: 'atlas', metrics: 'statistics',
  }[group];
  return Object.fromEntries(locales.map((lang) => [lang, base + '/' + lang + '/' + path + '/']));
}

export function configurationRows(edition: Replay['edition'], profiles: string | null) {
  const kits = kitIndex(edition.data, profiles);
  return edition.legacy ? bilingualContent(kits) : edition.trilingual ? trilingualContent(kits) : kits;
}

export function eventIndexes(data: Archive) {
  const locations = placeIndex(data);
  const indexes = new Map<string, string[]>();
  function add(path: string, id: string) {
    if (!indexes.has(path)) indexes.set(path, []);
    indexes.get(path)!.push(id);
  }
  for (const event of data.events) {
    add('years/' + event.on.slice(0, 4) + '.json', event.id);
    for(const region of eventRegions(event,locations)) {
      add('regions/' + slug.parse(region) + '.json', event.id);
    }
  }
  return indexes;
}

// Called only inside the fresh staging tree. No old edition bodies are copied.
export function writeDataset(api: string, state: Replay, log: Entry[], base: string, archive: string, profiles:string|null=null,issues:Issue[]=[]) {
  const { edition, reports, current } = state;
  const report = reports.at(-1);
  if (!report) return;
  const { revision, counts, total, contentHash, changes } = report;
  const { data, wiki, legacy } = edition;
  const locales = editionLanguages(edition);
  const languageInfo = legacy ? {} : { format: edition.trilingual ? 'trilingual' : datasetFormat, languages: locales };
  const versions = stamps(edition, log);
  const prefix = 'editions/' + revision + '/';
  const header = { schemaVersion, revision };
  const files: Record<string, FileInfo> = {};
  const buckets = new Map<string, Record<string, FileInfo>>();
  const save = (path: string, fields: object) => {
    const bytes = JSON.stringify({ ...header, ...fields }) + '\n';
    write(join(api, path), bytes);
    return fingerprint(bytes);
  };
  const snapshot = prefix + 'archive.json';
  write(join(api, snapshot), archive);
  files[snapshot] = fingerprint(archive);
  if(revision>=firstNewsIndex){
    const path=prefix+'news-index.json';
    files[path]=save(path,{...reportIndex(data),issues});
  }
  const subjectsData=subjectRows(data,revision,profilesFor(data,profiles).byEntity);
  if(revision>=109){
    files[prefix+'designs.json']=save(prefix+'designs.json',designDirectory(data));
    const parsed=JSON.parse(archive);
    for(const lang of locales){
      const path=prefix+'answers-'+lang+'.json';
      files[path]=save(path,{lang,archive:files[snapshot].sha256,...parentAnswers(parsed,lang,subjectsData)});
    }
  }
  if(revision>=102){
    files[prefix+'projects.json']=save(prefix+'projects.json',{projects:projectRows(data)});
    files[prefix+'questions.json']=save(prefix+'questions.json',packQuestions(JSON.parse(archive)));
  }
  if(revision>=95) files[prefix+'locations.json']=save(prefix+'locations.json',{events:locationRows(data)});
  const links = prefix + 'relations.json';
  files[links] = save(links, relations(data,revision));
  const configs = prefix+'kits.json';
  files[configs] = save(configs,{kits:configurationRows(edition,profiles)});
  const subjects=prefix+'subjects.json';
  files[subjects]=save(subjects,{subjects:subjectsData});
  for (const group of groups) {
    for (const row of data[group]) {
      const key = keyOf(group, row.id);
      const bucket = bucketPath(key);
      if (!buckets.has(bucket)) buckets.set(bucket, {});
      buckets.get(bucket)![key] = save('records/' + key + '.json', {
        group, record: row, batch: versions.get(row.id),
        ...current.get(key), ...(group === 'entities' ? { wiki: wiki[row.id] } : {}),
        sourceIds: sourceIds(row), pages: pages(base, group, row.id, locales),
      });
    }
  }
  for (const [path, records] of buckets) files[path] = save(path, { records });
  for (const [path, ids] of eventIndexes(data)) files[path] = save(path, { events: ids.sort() });
  if (revision > 1) {
    const from = revision - 1;
    const path = 'changes/' + from + '-' + revision + '.json';
    files[path] = save(path, { from, ...changes });
  }
  const manifest = save(prefix + 'manifest.json', {
    ...languageInfo, updatedAt: edition.last!.createdAt, total, counts, contentHash, files,
  });
  save('editions.json', {
    ...languageInfo, manifest, available: [revision],
    superseded: revision > 1 ? { first: 1, last: revision - 1, replacement: revision } : null,
  });
}
