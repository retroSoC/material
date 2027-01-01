import assert from 'node:assert/strict';
import { cpSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'astro';
import { chromium } from '@playwright/test';
import { fixture } from '../../tests/editorial-fixture';
import { history, replay } from '../editorial/history';
import { materialize } from '../editorial/output';
import { approvedIssues, insightPaths } from '../../site/src/lib/insights';
import { archiveSchema, languages } from '../../schemas/archive';
import { programIndex } from '../../site/src/lib/programs';
import { languageTags } from '../../site/src/lib/i18n';
import { read, digest, groups } from '../editorial/batch';
import { openDataset } from '../dataset/reader';
import { projectRows } from '../../site/src/lib/project-index';
import { fileMap, fingerprint } from './bundle';

// Exercise a switch and recovery without touching real approvals or a deployed site.
// The first candidate is the current signed edition. The second simulates
// removing the IHP report in a private copy of that edition's history.
process.env.SITE_BASE = '/material/';
process.env.SITE_ORIGIN = 'https://retrosoc.github.io';
const log = history('.');
const before = digest(log);
const active = log.at(-1)!.sequence;
const target = 'ihp-pilot-report';
const signed = [...replay(log).active.values()].map(({ snapshot }) => snapshot);
const affected = signed.filter(({ data }) => data.sources.some((source) => source.id === target));
assert(affected.length, 'The IHP source must be active for this rehearsal');
const retained = signed.filter((snapshot) => !affected.includes(snapshot));
// Derive expected membership directly from the signed input. Later editions
// may share the source, or keep records shared with an unaffected batch.
function expectedOutput(snapshots: typeof signed) {
  const ids = (group: (typeof groups)[number]) =>
    [...new Set(snapshots.flatMap(({ data }) => data[group].map((row) => row.id)))].sort();
  const data = archiveSchema.parse(Object.fromEntries(groups.map((g) => [g,
    [...new Map(snapshots.flatMap((s) => s.data[g].map((r) => [r.id,r] as const))).values()],
  ])));
  const paths = [
    ...insightPaths(approvedIssues(data, read('data/insights.yaml'))),
    ...programIndex(data).paths,
    '',
    'news/',
    'timeline/',
    'wiki/',
    'sources/',
    'resources/',
    'atlas/',
    'statistics/',
    'landscape/',
    'tapeouts/',
    ...ids('tapeouts').map(id => 'tapeouts/' + id + '/'),
    ...ids('entities').map((id) => 'wiki/' + id + '/'),
    ...ids('events').map((id) => 'events/' + id + '/'),
    ...ids('news').map((id) => 'news/' + id + '/'),
  ];
  return {
    records: groups.flatMap(ids).sort(),
    pages: languages.flatMap((lang) => paths.map((path) => '/material/' + lang + '/' + path)).sort(),
    reports: ids('news'),
  };
}
const expectedA = expectedOutput(signed);
const expectedB = expectedOutput(retained);
console.log('Affected batches:', affected.map(({ name }) => name).join(', '));
// Include the signed profile catalog alongside insights and release history.
const rehearsal = fixture({ withHistory: true });
const records: { name: string; revision: number; files: number; artifact: string; pages: number }[] = [];
try {
  const { out } = await materialize(rehearsal.root);
  const saved = rehearsal.path('candidate-a');
  cpSync(out, saved, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    async function exercise(name: string, revision: number) {
      // A preview server can retain a Windows directory handle after stop().
      // Serve a byte-identical copy so the actual staging swap is still tested.
      const served = rehearsal.path('browser-' + records.length);
      cpSync(out, served, { recursive: true });
      const artifact = fingerprint(fileMap(out));
      assert.equal(fingerprint(fileMap(served)), artifact);
      if (revision >= 102) {
        const reader = openDataset(join(served, 'api/v1'), revision);
        const archive = reader.snapshot();
        assert.deepEqual(reader.questions(), archive);
        assert.deepEqual(reader.projectIndex(), projectRows(archive));
      }
      const server = await preview({
        outDir: served,
        server: { host: '127.0.0.1', port: 4398 },
        logLevel: 'error',
      });
      try {
        const url = 'http://127.0.0.1:' + server.port + '/material/';
        const page = await browser.newPage({ reducedMotion: 'reduce' });
        const manifest = await (await page.request.get(url + 'manifest.json')).json();
        const data = await (await page.request.get(url + 'api/v1/archive.json')).json();
        assert.equal(manifest.revision, revision);
        assert.equal(data.revision, revision);
        const expected = revision === active ? expectedA : expectedB;
        assert.deepEqual(manifest.records.sort(), expected.records);
        assert.deepEqual(manifest.pages.sort(), expected.pages);
        assert.deepEqual(
          groups.flatMap((group) => data[group].map((item: { id: string }) => item.id)).sort(),
          expected.records,
        );
        assert.equal(manifest.records.includes('ihp-news'), revision === active);
        assert.equal(manifest.format, 'quadrilingual');
        assert.deepEqual(manifest.languages, languages);
        for (const lang of languages) {
          const home = url + lang + '/';
          assert((await page.goto(home))?.ok());
          assert.equal(await page.locator('html').getAttribute('lang'), languageTags[lang]);
          await page.locator('.launch-search').click();
          // This source occurs in the FSiC 2025 batch too. A copy of the
          // project can survive withdrawal, but its withdrawn talk must not.
          const talk='details/fsic-2025-s014/';
          const present=expected.pages.includes('/material/'+lang+'/'+talk);
          const quick=await (await page.request.get(home+'search.json')).json();
          for (const [path,visible] of [[talk,present],['news/ihp-news/',revision===active]] as const) {
            assert.equal(quick.some((r:{url:string})=>r.url==='/material/'+lang+'/'+path),visible);
            assert.equal((await page.request.get(home+path)).status(),visible?200:404);
          }
          if (active===121) assert.equal(present,revision===active);
          await page.locator('#lookup-query').fill('Greyhound');
          await page.locator('#lookup [data-engine=pagefind]').waitFor({timeout:8000});
          assert.equal(await page.locator('#lookup li a[href$="/'+talk+'"]').count(),present?1:0);
          await page.locator('#lookup-query').fill('TT01');
          await page.locator('#lookup [data-engine=pagefind]').waitFor({ timeout: 8000 });
          await page.locator('#lookup a[href$="/wiki/tiny-tapeout/"]').click();
          assert.equal(page.url(), home + 'wiki/tiny-tapeout/');
          assert.equal(
            (await page.request.get(home + 'news/ihp-news/')).status(),
            revision === active ? 200 : 404,
          );
          const feed = await (await page.request.get(home + 'feed.json')).json();
          assert.deepEqual(
            feed.items.map((item: { _archive: { id: string } }) => item._archive.id).sort(),
            expected.reports,
          );
          assert.equal(
            feed.items.some((r: { url: string }) => r.url.endsWith('/news/ihp-news/')),
            revision === active,
          );
        }
        await page.close();
        const files = fileMap(out);
        assert.equal(fingerprint(files), artifact);
        records.push({
          name,
          revision,
          pages: manifest.pages.length,
          files: Object.keys(files).length,
          artifact: fingerprint(files),
        });
      } finally {
        await server.stop();
      }
    }
    await exercise('A', active);
    await materialize(rehearsal.root, {
      kind: 'withdraw',
      target,
      editor: 'local-rehearsal',
      reason: 'Temporary removal in an isolated launch rehearsal',
    });
    await exercise('B', active + 1);
    renameSync(out, rehearsal.path('candidate-b'));
    renameSync(saved, out);
    await exercise('restore A', active);
  } finally {
    await browser.close();
  }
  assert.notEqual(records[0].artifact, records[1].artifact);
  assert.equal(records[0].artifact, records[2].artifact);
  assert.equal(digest(history('.')), before);
  mkdirSync('.cache/release', { recursive: true });
  writeFileSync(join('.cache/release', 'rehearsal.json'), JSON.stringify(records, null, 2) + '\n');
  console.log('REHEARSAL', JSON.stringify(records));
} finally {
  rehearsal.cleanup();
}
