import assert from 'node:assert/strict';
import { cpSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'astro';
import { chromium } from '@playwright/test';
import { fixture } from '../../tests/editorial-fixture';
import { history } from '../editorial/history';
import { materialize } from '../editorial/output';
import { digest } from '../editorial/batch';
import { fileMap, fingerprint } from './bundle';

// Exercise a switch and recovery without touching real approvals or a deployed site.
// The first candidate is the actual signed launch edition. The second simulates
// removing the IHP report in a private copy of that edition's history.
process.env.SITE_BASE = '/material/';
process.env.SITE_ORIGIN = 'https://retrosoc.github.io';
const before = digest(history('.'));
const rehearsal = fixture();
const records: { name: string; revision: number; files: number; artifact: string; pages: number }[] = [];
try {
  mkdirSync(rehearsal.path('editorial/history'));
  cpSync('editorial/history/000001.json', rehearsal.path('editorial/history/000001.json'));
  const { out } = await materialize(rehearsal.root);
  const saved = rehearsal.path('candidate-a');
  cpSync(out, saved, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    async function exercise(name: string, revision: number) {
      const server = await preview({
        outDir: out,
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
        assert.equal(manifest.records.includes('ihp-news'), revision === 1);
        for (const lang of ['zh', 'en']) {
          const home = url + lang + '/';
          assert((await page.goto(home))?.ok());
          assert.equal(await page.locator('html').getAttribute('lang'), lang);
          await page.locator('.launch-search').click();
          await page.locator('#lookup-query').fill('TT01');
          await page.locator('#lookup [data-engine=pagefind]').waitFor({ timeout: 8000 });
          await page.locator('#lookup a[href$="/wiki/tiny-tapeout/"]').click();
          assert.equal(page.url(), home + 'wiki/tiny-tapeout/');
          assert.equal((await page.request.get(home + 'news/ihp-news/')).status(), revision === 1 ? 200 : 404);
          const feed = await (await page.request.get(home + 'feed.json')).json();
          assert.equal(
            feed.items.some((r: { url: string }) => r.url.endsWith('/news/ihp-news/')),
            revision === 1,
          );
        }
        await page.close();
        const files = fileMap(out);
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
    await exercise('A', 1);
    await materialize(rehearsal.root, {
      kind: 'withdraw',
      target: 'ihp-pilot-report',
      editor: 'local-rehearsal',
      reason: 'Temporary removal in an isolated launch rehearsal',
    });
    await exercise('B', 2);
    renameSync(out, rehearsal.path('candidate-b'));
    renameSync(saved, out);
    await exercise('restore A', 1);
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
