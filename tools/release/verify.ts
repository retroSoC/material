import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'astro';
import { languages } from '../../schemas/archive';
import { digest, groups, read, profileCopy } from '../editorial/batch';
import { json, siteAddress, write } from '../editorial/distribution';
import { history } from '../editorial/history';
import { replayDataset } from '../dataset/replay';
import { verifyDataset } from '../dataset/verify';
import { readingCopy } from '../editorial/reading-copy';
import { materialize } from '../editorial/output';
import { assertLaunch, inventory } from './audit';
import { verifyLanguageEntry } from './language-entry';

const root = process.cwd();
const audit = join(root, '.cache/release');
process.env.SITE_BASE ??= '/material/';
process.env.SITE_ORIGIN ??= 'https://retrosoc.github.io';
const { origin, base, site } = siteAddress();
const log = history(root);
const dataset = replayDataset(log);
const { edition } = dataset;
const initial = process.argv.includes('--launch');
const report = inventory(root, edition, initial);
if (initial) assertLaunch(report);
assert(edition.active.size > 0, 'An empty release cannot be deployed');
const build = await materialize(root);
const { out } = build;
const manifest = JSON.parse(read(join(out, 'manifest.json')));
const paths: string[] = manifest.pages;
assert.equal(build.revision, report.revision);
assert.equal(manifest.revision, report.revision);
assert.equal(paths.length, build.pages);
assert.deepEqual(
  manifest.records,
  groups.flatMap((g) => edition.data[g].map((r) => r.id)),
);
assert.equal(new Set(manifest.records).size, manifest.records.length);
const published = JSON.parse(read(join(out, 'api/v1/archive.json')));
for (const group of groups) assert.deepEqual(published[group], edition.data[group]);
assert.deepEqual(published.wiki, edition.wiki);
console.log('DATASET_CHECK', JSON.stringify(verifyDataset(out, dataset, log, paths, profileCopy(root))));
const index = JSON.parse(read(join(out, 'pagefind/pagefind-entry.json')));
for (const lang of languages) assert.equal(index.languages[lang].page_count, paths.length / 2);
const known = new Set(
  readdirSync(out, { recursive: true, encoding: 'utf8' }).map((s) => s.replaceAll('\\', '/')),
);
const links = new Set<string>();
const targets = new Set<string>();
const errors = new Set<string>();
const screenshots = process.argv.includes('--screenshots');
const server = await preview({ outDir: out, server: { host: '127.0.0.1', port: 4399 }, logLevel: 'error' });
const local = 'http://127.0.0.1:' + server.port;
const samples = [
  ['香山', 'xiangshan'],
  ['XiangShan', 'xiangshan'],
  ['一生一芯', 'ysyx'],
  ['YSYX', 'ysyx'],
  ['TT01', 'tiny-tapeout'],
  ['RISC-V', 'risc-v'],
];
let views = 0;
const widths = [1320, 390];
try {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
  try {
    // One isolated browser context per viewport. Both traverse the same immutable build.
    const inventories = await Promise.all(widths.map(async (width) => {
      const anchors = new Map<string, string[]>();
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 880 },
        locale: width === 390 ? 'zh-TW' : 'en-GB',
        reducedMotion: 'reduce',
      });
      page.on('pageerror', (error) => errors.add(error.message));
      page.on('response', (response) => {
        if (!response.ok() && response.status() >= 400) errors.add(response.status() + ' ' + response.url());
      });
      page.on('requestfailed', (request) => {
        if (!request.failure()?.errorText.includes('ERR_ABORTED')) errors.add(request.url());
      });
      await verifyLanguageEntry(page, local + base + '/', width === 390 ? 'zh' : 'en');
      for (const url of paths) {
        const lang = url.slice(base.length + 1, base.length + 3);
        const route = url.slice(base.length + 3);
        assert(['zh', 'en'].includes(lang) && route.startsWith('/'), url);
        const response = await page.goto(local + url);
        assert(response?.ok(), url);
        const info = await page.evaluate(async () => {
          await document.fonts.ready;
          return {
            lang: document.documentElement.lang,
            headings: document.querySelectorAll('h1').length,
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            canonical: document.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href,
            peers: [...document.querySelectorAll<HTMLLinkElement>('link[hreflang]')].map((a) => [
              a.hreflang,
              a.href,
            ]),
            toggle: document.querySelector<HTMLAnchorElement>('.language')?.href,
            ids: [...document.querySelectorAll('[id]')].map((n) => n.id),
            links: [
              ...document.querySelectorAll<HTMLAnchorElement | HTMLLinkElement>('a[href],link[href]'),
            ].map((n) => n.href),
          };
        });
        assert.equal(info.lang, lang, url);
        if (route === '/events/tt01-opens/' || route === '/events/yosys-072-release/') {
          const id = route.split('/')[2];
          const endpoint = base + '/api/v1/records/events/' + id + '.json';
          const api = await page.request.get(local + endpoint);
          assert(api.ok(), endpoint);
          const item = await api.json();
          assert.equal(item.revision, manifest.revision);
          assert.equal(item.pages[lang], url);
          assert.deepEqual(item.record, edition.data.events.find((event) => event.id === id));
          assert.equal(await page.locator('h1').textContent(), item.record.title[lang]);
          assert.equal(await page.locator('main time').first().getAttribute('datetime'), item.record.on);
          for (const key of item.sourceIds) {
            const source = edition.data.sources.find((row) => row.id === key)!;
            assert(info.links.includes(new URL(source.url).href), source.url);
          }
        }
        assert.equal(info.headings, 1, url);
        assert(info.overflow <= 1, 'Horizontal overflow ' + width + ' ' + url);
        assert.equal(info.canonical, origin + url, url);
        assert.deepEqual(
          Object.fromEntries(info.peers),
          { zh: site + 'zh' + route, en: site + 'en' + route },
          url,
        );
        assert.equal(info.toggle, local + base + '/' + (lang === 'zh' ? 'en' : 'zh') + route, url);
        anchors.set(url, info.ids);
        for (const href of info.links) {
          const target = new URL(href);
          if (target.origin !== local && target.origin !== origin) continue;
          assert(target.pathname.startsWith(base + '/'), 'Link escaped site base ' + href + ' on ' + url);
          const path = target.pathname.slice(base.length + 1);
          const file = path.endsWith('/') || !path ? path + 'index.html' : path;
          assert(known.has(file) && existsSync(join(out, file)), 'Missing target ' + file + ' from ' + url);
          links.add(target.pathname);
          if (target.hash.length > 1) targets.add(target.pathname + target.hash);
        }
        views++;
        if (screenshots && ['/', '/wiki/ics55/', '/wiki/ieda/', '/timeline/', '/resources/'].includes(route)) {
          await page.screenshot({
            path: join(
              audit,
              lang + '-' + width + '-' + (route.split('/').filter(Boolean).join('-') || 'home') + '.png',
            ),
          });
        }
        if (route === '/') {
          await page.locator('.launch-search').waitFor();
          await page.keyboard.press('/');
          const input = page.locator('#lookup-query');
          await input.waitFor({ state: 'visible' });
          for (const [query, id] of samples) {
            if (!edition.data.entities.some((row) => row.id === id)) continue;
            await input.fill(query);
            await page.locator('#lookup [role=status][data-engine=pagefind]').waitFor({ timeout: 6000 });
            assert.equal(
              await page.locator('#lookup a[href="' + base + '/' + lang + '/wiki/' + id + '/"]').count(),
              1,
              lang + ' ' + query,
            );
          }
          await input.press('ArrowDown');
          assert(await page.locator('#lookup a:focus').count(), 'Keyboard navigation ' + url);
          await page.keyboard.press('Escape');
          await page.locator('.launch-search:focus').waitFor({ state: 'visible', timeout: 5000 });
          await page.locator('.language').click();
          assert.equal(page.url(), info.toggle);
        }
      }
      await page.close();
      assert.equal(anchors.size, paths.length, 'Incomplete or duplicate pages at width ' + width);
      return { width, anchors };
    }));
    // The last viewport must never overwrite missing anchors from the other one.
    for (const target of targets) {
      const [url, id] = target.split('#');
      for (const { width, anchors } of inventories) {
        assert(anchors.get(url)?.includes(decodeURIComponent(id)), 'Unknown fragment ' + target + ' at ' + width);
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.stop();
}
assert.equal(views, widths.length * paths.length);
assert.deepEqual([...errors], []);
const hashes = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => {
    const path = join(f.parentPath, f.name);
    return [
      relative(out, path).replaceAll('\\', '/'),
      createHash('sha256').update(readFileSync(path)).digest('hex'),
    ];
  })
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
const publicCheck = {
  site,
  revision: build.revision,
  history: edition.last?.id,
  artifact: digest(hashes),
  files: hashes.length,
  ...manifest.totals,
  views,
  links: links.size,
  fragments: targets.size,
  errors: errors.size,
};
for (const [name, { snapshot, review }] of edition.active) {
  write(join(audit, 'proofs', 'v' + report.revision, name + '.md'), readingCopy(snapshot, review));
}
write(join(audit, 'report.json'), json({ ...report, publicCheck }));
write(join(audit, 'files.json'), json(Object.fromEntries(hashes)));
console.log('RELEASE_CHECK', JSON.stringify(publicCheck));
console.log(
  'INTAKE',
  JSON.stringify(report.source),
  'Published batches',
  report.published,
  'Pending batches',
  report.pending,
);
