import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { languages } from '../schemas/archive';
import { readEdition } from '../site/src/lib/read-edition';
import { readTrace } from '../site/src/lib/read-trace';
import { datasetLanguages } from '../site/src/lib/record-keys';
import { fingerprint, writeDataset } from '../tools/dataset/files';
import { openDataset } from '../tools/dataset/reader';
import { replayDataset } from '../tools/dataset/replay';
import { publicFiles } from '../tools/editorial/distribution';
import { candidates } from '../tools/editorial/review';
import { history, issue, type Entry } from '../tools/editorial/history';
import { fixture } from './editorial-fixture';

function makePackage(dir: string, log: Entry[]) {
  const state = replayDataset(log);
  const api = join(dir, 'api/v1');
  publicFiles(dir, state.edition, [], log);
  writeDataset(api, state, log, '/material', readFileSync(join(api, 'archive.json'), 'utf8'));
  vi.stubGlobal('fetch', async (path: string) =>
    new Response(readFileSync(join(api, path.split('/api/v1/')[1]))));
  return api;
}

test('legacy packages remain bilingual and cannot be mistaken for a new language edition', { timeout: 30000 }, async () => {
  const f = fixture();
  try {
    const api = makePackage(f.path('legacy'), history('.').slice(0, 1));
    expect(openDataset(api, 1).languages).toEqual(['zh', 'en']);
    const signal = new AbortController().signal;
    const read = await readEdition(1, signal);
    expect(read.languages).toEqual(['zh', 'en']);
    expect(read.data.wiki['tiny-tapeout']).not.toHaveProperty('zh-tw');
    await expect(readTrace(['tiny-tapeout'], 'zh-tw', 1, signal)).rejects.toThrow(/unavailable/);
    expect(() => datasetLanguages({ revision: 98 })).toThrow(/format/);
    expect(() => datasetLanguages({ revision: 1, languages })).toThrow(/format/);
    expect(() => datasetLanguages({ revision: 1, format: 'trilingual' })).toThrow(/format/);
  } finally {
    vi.unstubAllGlobals();
    f.cleanup();
  }
});

test('v1 readers agree on four languages and reject mixed manifests, cached formats and incomplete snapshots',
  { timeout: 30000 }, async () => {
    const f = fixture();
    try {
      f.decide('tt01');
      const first = issue(undefined, candidates(f.root, f.state(), ['tt01'], 'Language example'));
      const api = makePackage(f.path('three'), [first]);
      const read = (file: string) => JSON.parse(readFileSync(join(api, file), 'utf8'));
      const save = (file: string, value: unknown) => {
        const text = JSON.stringify(value);
        writeFileSync(join(api, file), text);
        return fingerprint(text);
      };
      const root = read('editions.json');
      const file = 'editions/1/manifest.json';
      const manifest = read(file);
      for (const meta of [root, manifest]) expect(meta).toMatchObject({
        schemaVersion: 1, revision: 1, format: 'quadrilingual', languages: ['zh', 'zh-tw', 'en', 'ja'],
      });
      const client = openDataset(api, 1);
      const signal = new AbortController().signal;
      const initial = await readEdition(1, signal);
      expect(initial.data).toEqual(client.snapshot());
      expect(initial.languages).toEqual(languages);
      const item = client.get('entities', 'tiny-tapeout');
      expect(item.wiki).toEqual(initial.data.wiki['tiny-tapeout']);
      for (const lang of languages) {
        expect(item.pages[lang]).toBe('/material/' + lang + '/wiki/tiny-tapeout/');
        expect(item.wiki?.[lang]).toBeTruthy();
      }
      expect(await readEdition(1, signal, initial)).toBe(initial);
      await expect(readEdition(1, signal, { ...initial, languages: ['zh', 'en'] })).rejects.toThrow(/Replaced/);
      save('editions.json', { ...root, languages: ['zh', 'en'] });
      expect(() => openDataset(api, 1)).toThrow(/format/);
      await expect(readEdition(1, signal, initial)).rejects.toThrow(/format/);
      const unmarked = { ...manifest, format: undefined, languages: undefined };
      save('editions.json', { ...root, manifest: save(file, unmarked) });
      expect(() => openDataset(api, 1)).toThrow(/Mixed/);
      await expect(readEdition(1, signal)).rejects.toThrow(/Mixed/);
      // A matching file digest is insufficient if any required translation is missing.
      const archive = 'editions/1/archive.json';
      const partial = read(archive);
      const originalWiki = structuredClone(partial.wiki['tiny-tapeout']);
      delete partial.wiki['tiny-tapeout'].ja;
      manifest.files[archive] = save(archive, partial);
      save('editions.json', { ...root, manifest: save(file, manifest) });
      expect(() => openDataset(api, 1).snapshot()).toThrow(/ja/);
      await expect(readEdition(1, signal)).rejects.toThrow(/ja/);
      partial.wiki['tiny-tapeout'] = originalWiki;
      delete partial.wiki['tiny-tapeout']['zh-tw'];
      manifest.files[archive] = save(archive, partial);
      save('editions.json', { ...root, manifest: save(file, manifest) });
      expect(() => openDataset(api, 1).snapshot()).toThrow(/zh-tw/);
      await expect(readEdition(1, signal)).rejects.toThrow(/zh-tw/);
    } finally {
      vi.unstubAllGlobals();
      f.cleanup();
    }
  });
