import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bundle, fileMap, verifyBundle } from './bundle.ts';

type Trigger = {
  id: number;
  run_attempt: number;
  event: string;
  conclusion: string;
  head_branch: string;
  head_sha: string;
  path: string;
  repository: { full_name: string };
  head_repository: { full_name: string };
};

export function verifySource(
  run: Trigger,
  repo: string,
  id: string,
  sha: string,
  auto: boolean,
  tip: string,
  triggerAttempt?: string,
) {
  assert.equal(repo, 'retroSoC/material');
  assert.equal(run.repository.full_name, repo);
  assert.equal(run.head_repository.full_name, repo);
  assert.equal(run.event, 'push');
  assert.equal(run.path, '.github/workflows/check.yml');
  assert.equal(run.head_branch, 'main');
  assert.equal(run.conclusion, 'success');
  assert.equal(String(run.id), id);
  assert(/^[a-f0-9]{40}$/.test(sha) && run.head_sha === sha, 'Unexpected source revision');
  assert(Number.isSafeInteger(run.run_attempt) && run.run_attempt > 0);
  if (auto) {
    assert.equal(tip, sha, 'Superseded main push');
    assert.equal(triggerAttempt, String(run.run_attempt), 'Superseded check attempt');
  }
  return String(run.run_attempt);
}

function run() {
  const env = process.env;
  const [command, dir] = process.argv.slice(2);
  const repo = env.GITHUB_REPOSITORY!;
  assert.equal(repo, 'retroSoC/material');
  assert.equal(env.GITHUB_REF, 'refs/heads/main');
  if (command === 'stage') {
    assert.equal(env.GITHUB_EVENT_NAME, 'push');
    const result = bundle('.cache', dir, env.GITHUB_SHA!, env.GITHUB_RUN_ID!, env.GITHUB_RUN_ATTEMPT!);
    console.log('VERIFIED_PACKAGE', JSON.stringify(result));
    return;
  }
  const id = env.SOURCE_RUN!;
  const sha = env.SOURCE_SHA!;
  assert(/^[1-9]\d*$/.test(id), 'Invalid run number');
  assert(['workflow_run', 'workflow_dispatch'].includes(env.GITHUB_EVENT_NAME!));
  if (command === 'source') {
    const get = (path: string) =>
      JSON.parse(execFileSync('gh', ['api', 'repos/' + repo + '/' + path], { encoding: 'utf8' }));
    const source = get('actions/runs/' + id);
    const attempt = verifySource(
      source,
      repo,
      id,
      sha,
      env.GITHUB_EVENT_NAME === 'workflow_run',
      get('commits/main').sha,
      env.TRIGGER_ATTEMPT,
    );
    const workflow = get('actions/workflows/check.yml');
    assert.equal(source.workflow_id, workflow.id);
    const jobs = get('actions/runs/' + id + '/attempts/' + attempt + '/jobs').jobs as {
      name: string;
      conclusion: string;
      steps: { name: string; conclusion: string }[];
    }[];
    const preview = jobs.find((job) => job.name === 'preview' && job.conclusion === 'success');
    for (const name of ['Run full preview checks', 'Keep verified Pages bundle']) {
      assert(
        preview?.steps.some((s) => s.name === name && s.conclusion === 'success'),
        'Missing trusted step ' + name,
      );
    }
    appendFileSync(env.GITHUB_OUTPUT!, 'attempt=' + attempt + '\n');
  } else {
    assert.equal(command, 'verify');
    const { revision, artifact, files } = verifyBundle(dir, sha, id, env.SOURCE_ATTEMPT!);
    console.log('VERIFIED_PACKAGE', JSON.stringify({ sha, run: id, revision, artifact, files }));
    const inventory = fileMap(resolve(dir, 'public'));
    const checks = [
      'manifest.json',
      'api/v1/archive.json',
      'pagefind/pagefind-entry.json',
      'zh/index.html',
      'en/index.html',
      'zh/feed.json',
      'en/feed.json',
    ];
    const samples = checks.map((key) => {
      assert(inventory[key], key);
      return [key.replace(/index\.html$/, ''), inventory[key]];
    });
    appendFileSync(env.GITHUB_OUTPUT!, 'samples=' + JSON.stringify(samples) + '\n');
    appendFileSync(
      env.GITHUB_STEP_SUMMARY!,
      '### Verified publication\n\n- Source [' +
        sha +
        '](https://github.com/' +
        repo +
        '/commit/' +
        sha +
        ')\n- [Check run ' +
        id +
        '](https://github.com/' +
        repo +
        '/actions/runs/' +
        id +
        ')\n- Content version ' +
        revision +
        ' · ' +
        files +
        ' files\n- SHA-256 of the file inventory `' +
        artifact +
        '`\n',
    );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) run();
