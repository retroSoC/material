import { firstTableEdition } from '../../site/src/lib/answer-table';
import { statSync } from 'node:fs';
import {firstNewsIndex,reportIndex} from '../../site/src/lib/report-index';
import {designDirectory} from '../../site/src/lib/design-records';
import {projectRows} from '../../site/src/lib/project-index';
import { locationRows } from '../../site/src/lib/places';
import { subjectRows } from '../../site/src/lib/subject-file';
import { profilesFor } from '../../site/src/lib/profiles';
import { editionLanguages } from '../../site/src/lib/record-keys';
import { relations } from '../../site/src/lib/relations';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { groups } from '../editorial/batch';
import {approvedIssues} from '../../site/src/lib/insights';
import { siteAddress, stamps } from '../editorial/distribution';
import type { Entry } from '../editorial/history';
import { keyOf } from './contract';
import { configurationRows, eventIndexes } from './files';
import { openDataset } from './reader';
import type { Replay } from './replay';

export function verifyDataset(out: string, state: Replay, log: Entry[], pages: string[], profiles:string|null, copy:string|null) {
  const { edition, reports, current } = state;
  const { revision, contentHash, counts, changes } = reports.at(-1)!;
  const api = join(out, 'api/v1');
  const reader = openDataset(api, revision);
  assert.deepEqual(reader.languages, editionLanguages(edition));
  if (revision >= firstTableEdition) {
    // Wire sizes before transport compression, including both live marker reads.
    const dir='editions/'+revision+'/';
    const bytes=(path:string)=>statSync(join(api,path)).size;
    const shared=2*bytes('editions.json')+bytes(dir+'manifest.json')+
      bytes(dir+'kits.json')+bytes('changes/'+(revision-1)+'-'+revision+'.json');
    for(const lang of reader.languages) {
      const size=shared+bytes(dir+'answers-'+lang+'.json');
      assert(size<=1_500_000,'First answer exceeds budget for '+lang+' ('+size+' bytes)');
    }
  }
  const paths = new Set(pages);
  const versions = stamps(edition, log);
  assert.equal(reader.manifest.total, current.size);
  assert.equal(reader.manifest.contentHash, contentHash);
  assert.deepEqual(reader.manifest.counts, counts);
  assert.deepEqual(reader.snapshot(), {
    revision, updatedAt: edition.last!.createdAt,
    totals: { pages: pages.length, events: counts.events, news: counts.news, entities: counts.entities },
    ...edition.data, wiki: edition.wiki, versions: Object.fromEntries(versions),
  });
  assert(reader.manifest.files['editions/'+revision+'/relations.json'], 'Missing relationship index');
  assert.deepEqual(reader.relationshipIndex(), relations(edition.data, revision));
  assert(reader.manifest.files['editions/'+revision+'/kits.json'], 'Missing configuration index');
  if(revision>=firstNewsIndex){
    const {issues,...rows}=reader.newsIndex()!;
    assert.deepEqual(rows,reportIndex(edition.data));
    assert.deepEqual(issues, approvedIssues(edition.data,copy??'[]'));
    for(const lang of reader.languages){
      const prefix=siteAddress().base+'/'+lang+'/insights/';
      const expected=issues.map(i=>prefix+i.id+'/').sort();
      assert.deepEqual([...paths].filter(p=>p.startsWith(prefix)&&p!==prefix).sort(),expected);
    }
  }
  if(revision>=109){
    assert.deepEqual(reader.designs(),designDirectory(edition.data));
    reader.verifyAnswers();
  }
  if(revision>=102){
    assert.deepEqual(reader.projectIndex(),projectRows(edition.data));
    assert.deepEqual(reader.questions(),reader.snapshot());
  }
  if(revision>=95) assert.deepEqual(reader.locations(),locationRows(edition.data));
  assert.deepEqual(reader.subjects(),subjectRows(edition.data,revision,profilesFor(edition.data,profiles).byEntity));
  assert.deepEqual(reader.configurationIndex(),configurationRows(edition,profiles));
  if (revision > 1)
    assert.deepEqual(reader.changes(), { schemaVersion: 1, revision, from: revision - 1, ...changes });
  for (const group of groups) {
    for (const row of edition.data[group]) {
      const key = keyOf(group, row.id);
      const item = reader.get(group, row.id);
      assert.deepEqual(item.record, row, key);
      assert.deepEqual(item.batch, versions.get(row.id), key);
      assert.deepEqual(item.wiki, group === 'entities' ? edition.wiki[row.id] : undefined, key);
      assert.equal(item.contentHash, current.get(key)!.contentHash, key);
      assert.deepEqual(item.references, current.get(key)!.references, key);
      for (const lang of reader.languages) assert(paths.has(item.pages[lang]), item.pages[lang]);
    }
  }
  for (const [file, ids] of eventIndexes(edition.data)) {
    const [type, value] = file.slice(0, -5).split('/');
    assert.deepEqual(type === 'years' ? reader.events(value) : reader.events(undefined, value), ids.sort());
  }
  // A stale shard or past edition must not survive a withdrawal, even unlinked.
  for (const file of readdirSync(api, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath, file.name).slice(api.length + 1).replaceAll('\\', '/');
    if (path.includes('/')) assert(reader.reads.has(path), 'Unexpected dataset file ' + path);
  }
  return { files: reader.reads.size, bytes: [...reader.reads.values()].reduce((a, b) => a + b, 0) };
}
