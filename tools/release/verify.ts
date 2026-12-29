import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'astro';
import { languages } from '../../schemas/archive';
import { languageFromTag, languageTags } from '../../site/src/lib/i18n';
import { digest, groups, interfaceRevision, read, profileCopy } from '../editorial/batch';
import { json, siteAddress, write } from '../editorial/distribution';
import { history } from '../editorial/history';
import { replayDataset } from '../dataset/replay';
import { verifyDataset } from '../dataset/verify';
import { readingCopy } from '../editorial/reading-copy';
import { materialize } from '../editorial/output';
import { assertLaunch, inventory } from './audit';
import { verifyLanguageEntry } from './language-entry';

type Options = { launch?: boolean; screenshots?: boolean; port?: number };
export type FixtureBuild = { revision: number; pages: number; artifact: string; history: string };

// A retained rehearsal may only write audit evidence inside its own disposable tree.
export function fixtureRoot(root: string) {
  const actual = realpathSync(root);
  assert(dirname(actual) === realpathSync('.cache') && /^edition-test-[a-zA-Z0-9]+$/.test(basename(actual)),
    'Expected an isolated editorial fixture');
  assert(!existsSync(join(actual, '.git')), 'A rehearsal cannot target a checkout');
  for (const name of ['.cache', '.cache/release', '.cache/editorial/public', 'editorial/history', 'editorial/reviews']) {
    const path = join(actual, name);
    if (existsSync(path)) assert.equal(realpathSync(path), path, 'Redirected fixture directory');
  }
  return actual;
}

export async function verifyRelease(root: string, options: Options = {}, fixture?: FixtureBuild) {
  const audit = join(root, '.cache/release');
  process.env.SITE_BASE ??= '/material/';
  process.env.SITE_ORIGIN ??= 'https://retrosoc.github.io';
  const { origin, base, site } = siteAddress();
  const log = history(root);
  const dataset = replayDataset(log);
  const { edition } = dataset;
  const initial = options.launch ?? false;
  const report = inventory(root, edition, initial);
  if (initial) assertLaunch(report);
  assert(edition.active.size > 0, 'An empty release cannot be deployed');
  if (fixture) {
    assert.equal(fixtureRoot(root), root);
    assert(!edition.legacy && !edition.trilingual && edition.last?.id === fixture.history, 'Changed rehearsal history');
    assert.equal(edition.approvedUI, interfaceRevision(root), 'Changed rehearsal interface');
    assert([...edition.active.values()].every(({review}) => review.editor === 'Fixture editor'),
      'A retained rehearsal requires simulated approvals for every active batch');
  }
  // The production CLI always builds from signed history. Only the separate
  // fixture command can supply a previously materialized, fingerprinted copy.
  const build = fixture ? { ...fixture, out: join(root, '.cache/editorial/public') } : await materialize(root);
  const { out } = build;
  const manifest = JSON.parse(read(join(out, 'manifest.json')));
  const paths: string[] = manifest.pages;
  assert.equal(manifest.format, 'quadrilingual');
  assert.deepEqual(manifest.languages, languages);
  const pageSet = new Set(paths);
  assert.equal(pageSet.size, paths.length);
  const pagePrefix = base + '/';
  const localized = (path: string) => {
    const lang = languages.find(code => path.startsWith(pagePrefix + code + '/'));
    assert(lang, 'Unexpected language path ' + path);
    return { lang, route: path.slice(pagePrefix.length + lang.length) };
  };
  for (const path of paths) {
    const { route } = localized(path);
    for (const peer of languages) assert(pageSet.has(pagePrefix + peer + route), 'Missing peer for ' + path);
  }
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
  const dataCheck = verifyDataset(out, dataset, log, paths, profileCopy(root));
  console.log('DATASET_CHECK', JSON.stringify(dataCheck));
  const index = JSON.parse(read(join(out, 'pagefind/pagefind-entry.json')));
  const indexLanguages = languages.map(lang => languageTags[lang].toLowerCase());
  assert.deepEqual(Object.keys(index.languages).sort(), indexLanguages.sort());
  for (const lang of languages) {
    assert.equal(index.languages[languageTags[lang].toLowerCase()].page_count, paths.length / languages.length);
    const quick = JSON.parse(read(join(out, lang, 'search.json')));
    assert(Array.isArray(quick) && quick.length, 'Missing quick search for ' + lang);
    const destinations = new Set<string>();
    for (const item of quick) {
      assert(pageSet.has(item.url) && localized(item.url).lang === lang, 'Unexpected search destination for ' + lang);
      assert(!destinations.has(item.url), 'Duplicate search destination ' + item.url);
      destinations.add(item.url);
    }
  }
  const known = new Set(
    readdirSync(out, { recursive: true, encoding: 'utf8' }).map((s) => s.replaceAll('\\', '/')),
  );
  const links = new Set<string>();
  const targets = new Set<string>();
  const errors = new Set<string>();
  const screenshots = options.screenshots ?? false;
  const server = await preview({ outDir: out, server: { host: '127.0.0.1', port: options.port ?? 4399 }, logLevel: 'error' });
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
    if (options.port !== undefined) assert.equal(server.port, options.port, 'Requested preview port is busy');
    console.log('BROWSER_CHECK', local, paths.length, 'pages at', widths.join(' and '));
    const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
    try {
      // The root and recovery page are deliberately absent from manifest.pages.
      const entry = await browser.newPage({ javaScriptEnabled: false });
      assert((await entry.goto(local + pagePrefix))?.ok());
      assert.equal(await entry.locator('meta[http-equiv="refresh"]').count(), 0);
      assert.equal(await entry.locator('link[rel=canonical]').getAttribute('href'), site);
      assert.equal(await entry.locator('link[hreflang]').count(), languages.length);
      for (const lang of languages) {
        const tag = languageTags[lang];
        const link = entry.locator('a[hreflang="' + tag + '"]');
        assert(await link.isVisible());
        assert.equal(await link.getAttribute('href'), pagePrefix + lang + '/');
        assert.equal(await entry.locator('link[hreflang="' + tag + '"]').getAttribute('href'), site + lang + '/');
      }
      await entry.close();
      // One isolated browser context per viewport. Both traverse the same immutable build.
      const inventories = await Promise.all(widths.map(async (width) => {
        const anchors = new Map<string, string[]>();
        const page = await browser.newPage({
          viewport: { width, height: width === 390 ? 844 : 880 },
          locale: width === 390 ? 'ja-JP' : 'en-GB',
          reducedMotion: 'reduce',
        });
        let expected404: string | undefined;
        page.on('pageerror', (error) => errors.add(error.message));
        page.on('response', (response) => {
          if (response.status() === 404 && response.url() === expected404 && response.request().isNavigationRequest()) return;
          if (!response.ok() && response.status() >= 400) errors.add(response.status() + ' ' + response.url());
        });
        page.on('requestfailed', (request) => {
          if (!request.failure()?.errorText.includes('ERR_ABORTED')) errors.add(request.url());
        });
        await verifyLanguageEntry(page, local + pagePrefix, width === 390 ? 'ja' : 'en');
        for (const lang of languages) {
          expected404 = local + pagePrefix + lang + '/missing-language-check/';
          assert.equal((await page.goto(expected404))?.status(), 404);
          expected404 = undefined;
          assert.equal(await page.locator('html').getAttribute('lang'), languageTags[lang]);
          assert(await page.locator('h1 [lang="' + languageTags[lang] + '"]').isVisible());
          for (const peer of languages) {
            const link = page.locator('main a[hreflang="' + languageTags[peer] + '"]');
            assert(await link.isVisible());
            assert.equal(await link.getAttribute('href'), pagePrefix + peer + '/');
          }
        }
        for (const url of paths) {
          const { lang, route } = localized(url);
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
              toggles: [...document.querySelectorAll<HTMLAnchorElement>('a.language')].map(a => [a.hreflang, a.href]),
              ids: [...document.querySelectorAll('[id]')].map((n) => n.id),
              links: [
                ...document.querySelectorAll<HTMLAnchorElement | HTMLLinkElement>('a[href],link[href]'),
              ].map((n) => n.href),
            };
          });
          assert.equal(info.lang, languageTags[lang], url);
          assert.equal(languageFromTag(info.lang), lang, url);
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
          assert.equal(info.peers.length, languages.length, url);
          assert.deepEqual(Object.fromEntries(info.peers), Object.fromEntries(
            languages.map(peer => [languageTags[peer], site + peer + route]),
          ), url);
          const others = languages.filter(peer => peer !== lang);
          assert.equal(info.toggles.length, others.length, url);
          assert.deepEqual(Object.fromEntries(info.toggles), Object.fromEntries(
            others.map(peer => [languageTags[peer], local + pagePrefix + peer + route]),
          ), url);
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
          if (views % 500 === 0) console.log('Checked', views, 'of', widths.length * paths.length, 'views');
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
            for (const peer of others) {
              if (page.url() !== local + url) assert((await page.goto(local + url))?.ok());
              await page.locator('.language-toggle').click();
              await page.locator('a.language[data-lang="' + peer + '"]').click();
              assert.equal(page.url(), local + pagePrefix + peer + route);
            }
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
    ...(fixture ? { fixtureOnly: true } : {}),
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
  if (fixture) assert.equal(publicCheck.artifact, fixture.artifact, 'Rehearsal files changed during verification');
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
  return { publicCheck, dataCheck, published: report.published, pending: report.pending };
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  await verifyRelease(process.cwd(), {
    launch: process.argv.includes('--launch'), screenshots: process.argv.includes('--screenshots'),
  });
}
