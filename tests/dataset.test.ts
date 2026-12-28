import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'vitest';
import { digest } from '../tools/editorial/batch';
import { history, issue } from '../tools/editorial/history';
import { publicFiles } from '../tools/editorial/distribution';
import { catalog, compare } from '../tools/dataset/contract';
import { eventIndexes, fingerprint, writeDataset } from '../tools/dataset/files';
import { openDataset } from '../tools/dataset/reader';
import { replayDataset } from '../tools/dataset/replay';

const log = history(process.cwd()).slice(0, 64);
const empty = { added: [], modified: [], removed: [], invalidated: [] };

test('approved history: source corrections, UI-only updates and batch reuse', { timeout: 60_000 }, () => {
  const { reports, current, edition } = replayDataset(log);
  expect(reports).toHaveLength(64);
  expect(reports[42].changes).toEqual({
    ...empty, modified: ['sources/rvce-recap'],
    invalidated: ['entities/rvce-icas', 'events/rvce-course', 'news/rvce-course-news'],
  });
  expect(reports[62].changes).toEqual(empty);
  expect(reports[62].contentHash).toBe(reports[61].contentHash);
  expect(reports[63].changes).toEqual({
    ...empty, added: ['events/yosys-072-release', 'news/yosys-072-news', 'sources/yosys-072-source'],
  });
  expect(current.size).toBe(1597);
  const { data, wiki } = edition;
  const projects = data.entities.filter((e) => e.kind === 'project');
  expect(new Set(projects.map((e) => e.id)).size).toBe(112);
  expect(data.events.find((e) => e.id === 'yanqihu-tapeout')?.on).toBe('2021-07');
  expect(eventIndexes(data).get('regions/unknown.json')).toHaveLength(427);
  const corrected = structuredClone(wiki);
  corrected.yosys.en += ' Correction.';
  const delta = compare(current, catalog({ data, wiki: corrected, legacy: edition.legacy }));
  expect(delta.modified).toEqual(['entities/yosys']);
  expect(delta.invalidated).toContain('news/yosys-072-news');
  expect(digest({ en: 'a', zh: 'b' })).toBe(digest({ zh: 'b', en: 'a' }));
  expect(digest(['a', 'b'])).not.toBe(digest(['b', 'a']));
  corrected.yosys.en = '';
  expect(() => catalog({ data, wiki: corrected, legacy: edition.legacy })).toThrow();
});

test('deterministic package, trusted current version, evidence and withdrawal', { timeout: 30_000 }, () => {
  const root = mkdtempSync(join(tmpdir(), 'material-dataset-'));
  function build(name: string, entries: typeof log) {
    const out = join(root, name);
    const state = replayDataset(entries);
    publicFiles(out, state.edition, [], entries);
    const api = join(out, 'api/v1');
    writeDataset(api, state, entries, '/material', readFileSync(join(api, 'archive.json'), 'utf8'));
    return api;
  }
  try {
    const first = log.slice(0, 1);
    const api = build('first', first);
    const again = build('again', first);
    const file = 'records/events/tt01-opens.json';
    for (const name of ['editions.json', 'editions/1/manifest.json', file])
      expect(readFileSync(join(api, name), 'utf8')).toBe(readFileSync(join(again, name), 'utf8'));
    const reader = openDataset(api, 1);
    expect(reader.get('events', 'tt01-opens')).toMatchObject({
      revision: 1, record: { on: '2022-08-17' }, sourceIds: ['tt01-report', 'shuttle-list'],
      pages: { zh: '/material/zh/events/tt01-opens/', en: '/material/en/events/tt01-opens/' },
    });
    expect(reader.get('sources', 'tt01-report').record).toMatchObject({ published: '2022-09-04' });
    reader.get('sources', 'shuttle-list');
    const offline = join(root, 'offline');
    for (const path of reader.reads.keys()) {
      mkdirSync(dirname(join(offline, path)), { recursive: true });
      copyFileSync(join(api, path), join(offline, path));
    }
    const sample = openDataset(offline, 1);
    const event = sample.get('events', 'tt01-opens');
    expect(event.sourceIds.map((id) => sample.get('sources', id).record.id)).toEqual(event.sourceIds);
    expect(reader.events('2022', 'unknown')).toContain('tt01-opens');
    expect(() => reader.get('events', 'missing')).toThrow(/Unavailable/);
    expect(() => reader.get('events', '../sources')).toThrow();
    expect(() => reader.events('../../')).toThrow();
    expect(() => openDataset(api, 2)).toThrow(/Stale/);
    expect(() => replayDataset([log[1]])).toThrow(/Invalid publication history/);

    const withdrawal = issue(first[0], {
      kind: 'withdraw', target: 'tt01-report', editor: 'Test', reason: 'Withdrawal exercise',
    });
    const next = build('next', [...first, withdrawal]);
    const after = openDataset(next, 2);
    expect(after.changes().removed).toContain('events/tt01-opens');
    expect(JSON.stringify(after.changes())).not.toContain('https://');
    expect(() => after.get('events', 'tt01-opens')).toThrow(/Unavailable/);
    expect(() => openDataset(next, 1)).toThrow(/Stale/);
    expect(JSON.stringify(after.snapshot())).not.toContain('tt01-report');
    expect(readdirSync(join(next, 'editions'))).toEqual(['2']);
    writeFileSync(join(api, file), '{}');
    expect(() => openDataset(api, 1).get('events', 'tt01-opens')).toThrow(/Integrity/);
    writeFileSync(join(api, 'editions/1/archive.json'), readFileSync(join(next, 'editions/2/archive.json')));
    expect(() => openDataset(api, 1).snapshot()).toThrow(/Integrity/);
    const rootPath = join(next, 'editions.json');
    const manifestPath = join(next, 'editions/2/manifest.json');
    const index = JSON.parse(readFileSync(rootPath, 'utf8'));
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    expect(after.manifest.updatedAt).toBe(withdrawal.createdAt);
    writeFileSync(rootPath, JSON.stringify({ ...index, superseded: { first: 1, last: 2, replacement: 3 } }));
    expect(() => openDataset(next, 2)).toThrow(/superseded/);
    function replaceManifest(value: unknown) {
      const bytes = JSON.stringify(value);
      writeFileSync(manifestPath, bytes);
      writeFileSync(rootPath, JSON.stringify({ ...index, manifest: fingerprint(bytes) }));
    }
    replaceManifest({ ...manifest, total: 0 });
    expect(() => openDataset(next, 2)).toThrow(/total/);
    replaceManifest({ ...manifest, updatedAt: undefined });
    expect(() => openDataset(next, 2)).toThrow();
    replaceManifest({ ...manifest, contentHash: '0'.repeat(64) });
    expect(() => openDataset(next, 2).snapshot()).toThrow(/contents/);
    const partial = JSON.stringify({ revision: 2 });
    const path = 'editions/2/archive.json';
    writeFileSync(join(next, path), partial);
    manifest.files[path] = fingerprint(partial);
    replaceManifest(manifest);
    expect(() => openDataset(next, 2).snapshot()).toThrow();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
