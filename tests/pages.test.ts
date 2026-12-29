import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { bundle, fileMap, fingerprint, site, verifyBundle } from '../tools/release/bundle';
import { productionSamples, verifySource } from '../tools/release/pages';

const repo = 'retroSoC/material';
const sha = 'b'.repeat(40);
const run = {
  id: 456,
  run_attempt: 2,
  event: 'push',
  conclusion: 'success',
  head_branch: 'main',
  head_sha: sha,
  path: '.github/workflows/check.yml',
  repository: { full_name: repo },
  head_repository: { full_name: repo },
};

test('bind auto deployment and manual recovery to successful main push checks', () => {
  expect(verifySource(run, repo, '456', sha, true, sha, '2')).toBe('2');
  expect(() => verifySource(run, repo, '456', sha, true, sha, '1')).toThrow('Superseded check attempt');
  expect(() => verifySource(run, repo, '456', sha, true, sha)).toThrow('Superseded check attempt');
  expect(verifySource(run, repo, '456', sha, false, 'a'.repeat(40))).toBe('2');
  expect(() => verifySource(run, repo, '456', sha, true, 'a'.repeat(40))).toThrow('Superseded');
  for (const patch of [
    { event: 'pull_request' },
    { event: 'workflow_dispatch' },
    { head_branch: 'dev/other' },
    { id: 123 },
    { head_sha: 'a'.repeat(40) },
    { conclusion: 'failure' },
    { path: '.github/workflows/pages.yml' },
    { run_attempt: 0 },
    { repository: { full_name: 'other/repo' } },
    { head_repository: { full_name: 'other/repo' } },
  ]) {
    for (const auto of [false, true])
      expect(() => verifySource({ ...run, ...patch }, repo, '456', sha, auto, sha, '2')).toThrow();
  }
});

test('only the public tree survives transfer and a changed, missing or extra file fails verification', () => {
  mkdirSync('.cache', { recursive: true });
  const root = mkdtempSync(resolve('.cache', 'pages-test-'));
  try {
    const input = join(root, 'editorial/public');
    const dir = join(root, 'package');
    function save(path: string, text: string) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }
    save(join(root, 'editorial/review.yaml'), 'private fixture');
    for (const name of ['index.html', '404.html', 'pagefind/pagefind.js', 'pagefind/pagefind-entry.json', 'api/v1/archive.json', 'sitemap.xml'])
      save(join(input, name), 'fixture');
    const languages = ['zh', 'zh-tw', 'en', 'ja'];
    for (const lang of languages) {
      save(join(input, lang, 'index.html'), '<link href="' + site + lang + '/">');
      save(join(input, lang, 'search.json'), '[]');
      save(join(input, lang, 'feed.json'), '{}');
    }
    save(
      join(input, 'manifest.json'),
      JSON.stringify({ revision: 1, format: 'quadrilingual', languages, pages: languages.map(lang => '/material/' + lang + '/') }),
    );
    const files = fileMap(input);
    const publicCheck = {
      site,
      revision: 1,
      views: 8,
      pages: 4,
      files: Object.keys(files).length,
      errors: 0,
      artifact: fingerprint(files),
    };
    save(join(root, 'release/report.json'), JSON.stringify({ publicCheck: { ...publicCheck, fixtureOnly: true } }));
    expect(() => bundle(root, dir, sha, '456', '2')).toThrow('Refuse a rehearsal report');
    save(join(root, 'release/report.json'), JSON.stringify({ publicCheck, issues: ['excluded fixture'] }));
    const result = bundle(root, dir, sha, '456', '2');
    expect(result.artifact).toBe(publicCheck.artifact);
    expect(result.legacy).toBe(false);
    expect(productionSamples(files,false)).toHaveLength(11);
    expect(productionSamples(files, result.legacy).map(([path]) => path).sort()).toEqual([
      'api/v1/archive.json', 'manifest.json', 'pagefind/pagefind-entry.json',
      ...languages.flatMap(lang => [lang + '/', lang + '/feed.json']),
    ].sort());
    expect(() => productionSamples({ ...files, 'zh-tw/feed.json': '' }, false)).toThrow();
    expect(readFileSync(join(dir, 'build.json'), 'utf8')).not.toContain('fixture');
    expect(() => verifyBundle(dir, sha, '456', '1')).toThrow();
    expect(() => verifyBundle(dir, 'a'.repeat(40), '456', '2')).toThrow();
    const receipt = readFileSync(join(dir, 'build.json'), 'utf8');
    save(join(dir, 'build.json'), JSON.stringify({ ...JSON.parse(receipt), fixtureOnly: true }));
    for (const manual of [false, true])
      expect(() => verifyBundle(dir, sha, '456', '2', manual)).toThrow('Refuse a rehearsal receipt');
    save(join(dir, 'build.json'), receipt);
    for (const change of ['changed', 'missing', 'extra']) {
      const path = join(dir, 'public/index.html');
      if (change === 'changed') save(path, 'another file');
      if (change === 'missing') rmSync(path);
      if (change === 'extra') save(join(dir, 'public/editorial/review.yaml'), 'unexpected');
      expect(() => verifyBundle(dir, sha, '456', '2')).toThrow();
      save(path, 'fixture');
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('only manual restore accepts an unmarked historical pair and its seven live samples', () => {
  mkdirSync('.cache', { recursive: true });
  const dir = mkdtempSync(resolve('.cache', 'legacy-pages-test-'));
  try {
    const root = join(dir, 'public');
    function save(name: string, body = 'fixture') {
      const target = join(root, name);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, body);
    }
    function receipt(languages: string[], format?: string, pages = languages.map(lang => '/material/' + lang + '/'), views = 2 * pages.length, revision = 1) {
      save('manifest.json', JSON.stringify({ revision, format, languages, pages }));
      const files = fileMap(root);
      writeFileSync(join(dir, 'build.json'), JSON.stringify({
        revision, sha, run: '456', attempt: '1', errors: 0, site, pages: pages.length, views,
        files: Object.keys(files).length, artifact: fingerprint(files),
      }));
      return files;
    }
    const verify = (manual = false) => verifyBundle(dir, sha, '456', '1', manual);
    for (const name of ['index.html', 'pagefind/pagefind.js', 'pagefind/pagefind-entry.json', 'api/v1/archive.json', 'sitemap.xml'])
      save(name);
    const pair = ['zh', 'en'];
    const triple = ['zh', 'zh-tw', 'en'];
    for (const lang of pair) {
      save(lang + '/index.html', '<link href="' + site + lang + '/">');
      save(lang + '/feed.json');
    }
    const files = receipt(pair);
    expect(() => verify()).toThrow();
    expect(verify(true).legacy).toBe(true);
    receipt(pair, undefined, undefined, undefined, 97);
    expect(verify(true).legacy).toBe(true);
    receipt(pair, undefined, undefined, undefined, 98);
    expect(() => verify(true)).toThrow();
    receipt(pair);
    expect(productionSamples(files, true)).toHaveLength(7);
    expect(() => productionSamples(files, false)).toThrow();
    for (const format of ['trilingual', 'bilingual', 'unknown']) {
      receipt(pair, format);
      expect(() => verify(true)).toThrow();
    }
    receipt(triple);
    expect(() => verify(true)).toThrow();
    receipt(triple, 'trilingual');
    expect(() => verify(true)).toThrow();
    save('404.html');
    save('zh-tw/index.html', '<link href="' + site + 'zh-tw/">');
    save('zh-tw/feed.json');
    receipt(pair);
    expect(() => verify(true)).toThrow();
    receipt(triple, 'trilingual',undefined,undefined,98);
    expect(() => verify(true)).toThrow(/quick search/);
    for (const lang of triple) save(lang + '/search.json');
    receipt(triple, 'trilingual', undefined, 4,105);
    expect(() => verify(true)).toThrow();
    const prior=receipt(triple, 'trilingual', undefined, undefined,105);
    expect(() => verify()).toThrow();
    expect(verify(true).trilingual).toBe(true);
    expect(productionSamples(prior,false,true)).toHaveLength(9);
    receipt(triple, 'trilingual', undefined, undefined,106);
    expect(() => verify(true)).toThrow();
    save('ja/index.html', '<link href="' + site + 'ja/">');
    save('ja/feed.json');
    save('ja/search.json');
    receipt(triple, 'trilingual', undefined, undefined,105);
    expect(() => verify(true)).toThrow(/Mixed/);
    const four=[...triple,'ja'];
    receipt(four,'quadrilingual');
    expect(verify().trilingual).toBe(false);
    save('zh/wiki/test/index.html');
    receipt(four, 'quadrilingual', [...four.map(lang => '/material/' + lang + '/'), '/material/zh/wiki/test/']);
    expect(() => verify()).toThrow(/Missing language peer/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PR checks are read-only and only the protected deploy job can publish', () => {
  const workflow = (name: string) => parse(readFileSync('.github/workflows/' + name + '.yml', 'utf8'));
  const check = workflow('check');
  const pages = workflow('pages');
  expect(check.permissions).toEqual({ contents: 'read' });
  const steps = check.jobs.preview.steps;
  const index = steps.findIndex((s: { name: string }) => s.name === 'Run full preview checks');
  expect(index).toBeGreaterThan(0);
  for (const step of steps.filter(
    (s: { uses?: string; run?: string }) =>
      s.uses?.startsWith('actions/upload-artifact@') || s.run?.includes('pages.ts stage'),
  )) {
    expect(steps.indexOf(step)).toBeGreaterThan(index);
    expect(step.if).toContain("github.event_name == 'push'");
    expect(step.if).toContain("github.ref == 'refs/heads/main'");
  }
  expect(Object.keys(pages.on).sort()).toEqual(['workflow_dispatch', 'workflow_run']);
  expect(pages.on.workflow_run).toEqual({ workflows: [check.name], types: ['completed'], branches: ['main'] });
  expect(pages.jobs.prepare.permissions).toEqual({ contents: 'read', actions: 'read' });
  expect(pages.jobs.prepare.if).toContain("github.event.workflow_run.event == 'push'");
  expect(pages.jobs.prepare.if).toContain("github.event.workflow_run.conclusion == 'success'");
  const deploy = pages.jobs.deploy;
  expect(deploy.needs).toBe('prepare');
  expect(deploy.environment.name).toBe('github-pages');
  expect(deploy.permissions).toEqual({ pages: 'write', 'id-token': 'write' });
  expect(pages.jobs.online.needs).toEqual(['prepare', 'deploy']);
  expect(pages.jobs.online.permissions).toEqual({});
  expect(pages.jobs.prepare.outputs.legacy).toBe('${{ steps.integrity.outputs.legacy }}');
  const online = pages.jobs.online.steps[0];
  expect(online.env.LEGACY).toBe('${{ needs.prepare.outputs.legacy }}');
  expect(online.run).toContain("if (legacy || trilingual) assert.equal(process.env.GITHUB_EVENT_NAME, 'workflow_dispatch')");
  expect(online.run).toContain("legacy ? ['zh', 'en'] : trilingual ? ['zh', 'zh-tw', 'en'] : ['zh', 'zh-tw', 'en', 'ja']");
  expect(online.run).toContain('assert.equal(samples.size, required.length)');
  expect(online.run).toContain('assert.equal(digest, samples.get(key), key)');
  expect(deploy.steps).toHaveLength(1);
  expect(deploy.steps[0].uses).toMatch(/^actions\/deploy-pages@[a-f0-9]{40}$/);
  for (const step of [...steps, ...pages.jobs.prepare.steps])
    if (step.uses) expect(step.uses).toMatch(/@[a-f0-9]{40}$/);
});
