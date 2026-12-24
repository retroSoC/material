import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { parse } from 'yaml';
import { expect, test } from 'vitest';
import { bundle, fileMap, fingerprint, site, verifyBundle } from '../tools/release/bundle';
import { verifySource } from '../tools/release/pages';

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
    for (const name of ['index.html', 'pagefind/pagefind.js', 'api/v1/archive.json', 'sitemap.xml'])
      save(join(input, name), 'fixture');
    for (const lang of ['zh', 'en'])
      save(join(input, lang, 'index.html'), '<link href="' + site + lang + '/">');
    save(
      join(input, 'manifest.json'),
      JSON.stringify({ revision: 1, languages: ['zh', 'en'], pages: ['/material/zh/', '/material/en/'] }),
    );
    const files = fileMap(input);
    const publicCheck = {
      site,
      revision: 1,
      views: 4,
      pages: 2,
      files: Object.keys(files).length,
      errors: 0,
      artifact: fingerprint(files),
    };
    save(join(root, 'release/report.json'), JSON.stringify({ publicCheck, issues: ['excluded fixture'] }));
    const result = bundle(root, dir, sha, '456', '2');
    expect(result.artifact).toBe(publicCheck.artifact);
    expect(readFileSync(join(dir, 'build.json'), 'utf8')).not.toContain('fixture');
    expect(() => verifyBundle(dir, sha, '456', '1')).toThrow();
    expect(() => verifyBundle(dir, 'a'.repeat(40), '456', '2')).toThrow();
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
  expect(deploy.steps).toHaveLength(1);
  expect(deploy.steps[0].uses).toMatch(/^actions\/deploy-pages@[a-f0-9]{40}$/);
  for (const step of [...steps, ...pages.jobs.prepare.steps])
    if (step.uses) expect(step.uses).toMatch(/@[a-f0-9]{40}$/);
});
