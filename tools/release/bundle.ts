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
      /^(?:_astro|api|en|illustrations|licenses|pagefind|zh)\/|^(?:404\.html|index\.html|manifest\.json|mark\.svg|sitemap\.xml)$/.test(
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

export function verifyBundle(dir: string, sha: string, run: string, attempt: string) {
  assert(
    /^[a-f0-9]{40}$/.test(sha) && /^[1-9]\d*$/.test(run) && /^[1-9]\d*$/.test(attempt),
    'Invalid run identity',
  );
  const receipt = object(dir, 'build.json');
  assert.equal(receipt.sha, sha);
  assert.equal(receipt.run, run);
  assert.equal(receipt.attempt, attempt);
  assert.equal(receipt.site, site);
  assert.equal(receipt.errors, 0);
  const root = join(dir, 'public');
  const manifest = object(root, 'manifest.json');
  assert(Number.isSafeInteger(manifest.revision) && manifest.revision > 0);
  assert.equal(receipt.revision, manifest.revision);
  assert.equal(receipt.pages, manifest.pages.length);
  assert.equal(receipt.views, receipt.pages * 2);
  assert.deepEqual(manifest.languages, ['zh', 'en']);
  const files = fileMap(root);
  assert.equal(Object.keys(files).length, receipt.files);
  assert.equal(fingerprint(files), receipt.artifact, 'Candidate differs from the tested artifact');
  for (const path of [
    'index.html',
    'en/index.html',
    'zh/index.html',
    'pagefind/pagefind.js',
    'api/v1/archive.json',
    'sitemap.xml',
  ])
    assert(files[path], path);
  for (const lang of manifest.languages) {
    assert(readFileSync(join(root, lang, 'index.html'), 'utf8').includes('href="' + site + lang + '/"'));
  }
  return { revision: receipt.revision, artifact: fingerprint(files), files: receipt.files };
}

export function bundle(cache: string, dir: string, sha: string, run: string, attempt: string) {
  const { publicCheck } = object(join(cache, 'release'), 'report.json');
  mkdirSync(dir);
  cpSync(join(cache, 'editorial/public'), join(dir, 'public'), { recursive: true });
  writeFileSync(join(dir, 'build.json'), JSON.stringify({ ...publicCheck, sha, run, attempt }) + '\n');
  return verifyBundle(dir, sha, run, attempt);
}
