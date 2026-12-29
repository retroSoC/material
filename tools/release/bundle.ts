import { lastBilingualRevision, lastTrilingualRevision, legacyLanguages, trilingualLanguages, currentLanguages } from '../../site/src/lib/record-keys.ts';
import { createHash } from 'node:crypto';
import { cpSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import assert from 'node:assert/strict';

export const site = 'https://retrosoc.github.io/material/';
const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');
const object = (dir: string, name: string) => JSON.parse(readFileSync(join(dir, name), 'utf8'));

export function fileMap(dir: string) {
  const files: Record<string, string> = {};
  assert(lstatSync(dir).isDirectory(), 'Expected a real site directory');
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    assert(entry.isFile(), 'Refuse symlinks and special files');
    const file = join(entry.parentPath, entry.name);
    const key = relative(dir, file).replaceAll('\\', '/');
    assert(
      /^(?:_astro|api|en|ja|illustrations|licenses|pagefind|zh|zh-tw)\/|^(?:404\.html|index\.html|manifest\.json|mark\.svg|sitemap\.xml)$/.test(
        key,
      ),
      'Unexpected public file ' + key,
    );
    assert(!key.split('/').some((segment) => segment.startsWith('.')), 'Hidden file in release');
    files[key] = hash(file);
  }
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

// Hash the same ordered list as the browser audit. Checks run without installing
// packages in the job that receives the archive from a previous workflow.
export function fingerprint(files: Record<string, string>) {
  return createHash('sha256')
    .update(JSON.stringify(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))))
    .digest('hex');
}

// The Pages verifier runs in a clean Node checkout with no package installation.
// Keep the closed list here independent of the schema module and its npm imports.

export function verifyBundle(dir: string, sha: string, run: string, attempt: string, manual = false) {
  assert(
    /^[a-f0-9]{40}$/.test(sha) && /^[1-9]\d*$/.test(run) && /^[1-9]\d*$/.test(attempt),
    'Invalid run identity',
  );
  const receipt = object(dir, 'build.json');
  assert(!Object.hasOwn(receipt, 'fixtureOnly'), 'Refuse a rehearsal receipt');
  assert.equal(receipt.sha, sha);
  assert.equal(receipt.run, run);
  assert.equal(receipt.attempt, attempt);
  assert.equal(receipt.site, site);
  assert.equal(receipt.errors, 0);
  const root = join(dir, 'public');
  const manifest = object(root, 'manifest.json');
  assert(Number.isSafeInteger(manifest.revision) && manifest.revision > 0);
  assert.equal(receipt.revision, manifest.revision);
  assert(Array.isArray(manifest.pages) && manifest.pages.length > 0);
  assert.equal(receipt.pages, manifest.pages.length);
  assert.equal(receipt.views, receipt.pages * 2);
  // Only an explicitly requested restore may accept a historical unmarked release.
  const legacy = manual && manifest.revision <= lastBilingualRevision && !Object.hasOwn(manifest, 'format');
  const trilingual = manual && manifest.revision > lastBilingualRevision &&
    manifest.revision <= lastTrilingualRevision && manifest.format === 'trilingual';
  if (!legacy && !trilingual) assert.equal(manifest.format, 'quadrilingual');
  const languages: readonly string[] = legacy ? legacyLanguages : trilingual ? trilingualLanguages : currentLanguages;
  assert.deepEqual(manifest.languages, languages);
  const files = fileMap(root);
  assert.equal(Object.keys(files).length, receipt.files);
  assert.equal(fingerprint(files), receipt.artifact, 'Candidate differs from the tested artifact');
  for (const path of [
    'index.html',
    ...languages.flatMap(lang => [lang + '/index.html', lang + '/feed.json']),
    'pagefind/pagefind-entry.json',
    'pagefind/pagefind.js',
    'api/v1/archive.json',
    'sitemap.xml',
  ])
    assert(files[path], path);
  if (legacy || trilingual) assert(!Object.keys(files).some(path=>path.startsWith('ja/')), 'Mixed language formats');
  if (legacy) {
    assert(!Object.keys(files).some(path => path.startsWith('zh-tw/')), 'Mixed language formats');
  } else {
    assert(files['404.html'], 'Missing recovery page');
    const pages = new Set<string>(manifest.pages);
    assert.equal(pages.size, manifest.pages.length);
    const base = new URL(site).pathname;
    const routes = Object.keys(files).filter(path => path.endsWith('/index.html'));
    assert.deepEqual(routes.map(path => base + path.slice(0, -'index.html'.length)).sort(), [...pages].sort());
    for (const path of pages) {
      const lang = languages.find(code => path.startsWith(base + code + '/'));
      assert(lang, 'Unexpected page language');
      const route = path.slice(base.length + lang.length);
      for (const peer of languages) assert(pages.has(base + peer + route), 'Missing language peer');
    }
    for (const lang of languages) assert(files[lang + '/search.json'], 'Missing quick search for ' + lang);
  }
  for (const lang of languages) {
    assert(readFileSync(join(root, lang, 'index.html'), 'utf8').includes('href="' + site + lang + '/"'));
  }
  return { revision: receipt.revision, artifact: receipt.artifact, files: receipt.files, legacy, trilingual };
}

export function bundle(cache: string, dir: string, sha: string, run: string, attempt: string) {
  const { publicCheck } = object(join(cache, 'release'), 'report.json');
  assert(!Object.hasOwn(publicCheck, 'fixtureOnly'), 'Refuse a rehearsal report');
  mkdirSync(dir);
  cpSync(join(cache, 'editorial/public'), join(dir, 'public'), { recursive: true });
  writeFileSync(join(dir, 'build.json'), JSON.stringify({ ...publicCheck, sha, run, attempt }) + '\n');
  return verifyBundle(dir, sha, run, attempt);
}
