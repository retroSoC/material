// Read candidate files as data only. This is an independent scope and
// regression check for the additive tools pilot, not a code sandbox.
import { fullSha, positive, read, requireState } from './authority.ts';
import { inventoryOnly, replayOnly, reviewInventory, reviewReplay } from './automation-policy.ts';

type File = { filename: string; previous_filename?: string; status: string };
export function pair(count: number, files: File[]) {
  const tool = files.find(f => /^tools\/workflow\/[a-z][a-z0-9-]{0,48}\.ts$/.test(f.filename));
  const name = tool?.filename.slice('tools/workflow/'.length, -3);
  const test = files.find(f => f.filename === 'tests/' + name + '.test.ts');
  if (count !== 2 || count !== files.length || !name || !test || !tool ||
    files.some(f => f.previous_filename || f.status !== 'added')) return null;
  return { name, tool: tool.filename, test: test.filename };
}

export function inspectSources(name: string, source: string, tests: string) {
  // Reject privilege requests, new dependencies, disabled tests and dynamic
  // execution. Existing tests and build settings must be byte-for-byte intact.
  const unsafe = /\b(?:process|globalThis|eval|Function|fetch|require|WebSocket|Worker|Deno|Bun|constructor|__proto__)\b|\bimport\s*\(|@ts-(?:no)?check|@ts-(?:ignore|expect-error)|\.\s*(?:skip|only|todo|fails|mock|stubGlobal)\b/;
  requireState(!unsafe.test(source + '\n' + tests) &&
    !/\bimport\b|\bfrom\s*['"]/.test(source) && /export (?:function|const) /.test(source),
    'Unsupported capability');
  const imports = [...tests.matchAll(/^import\s+[^;]+?\s+from\s+['"]([^'"]+)['"];$/gm)];
  const dependencies = imports.map(item => item[1]).sort();
  requireState(dependencies.length === 2 && dependencies[0] === '../tools/workflow/' + name &&
    dependencies[1] === 'vitest' && (tests.match(/\bimport\b/g) ?? []).length === 2 &&
    (tests.match(/\bit\s*\(/g) ?? []).length >= 2 && (tests.match(/\bexpect\s*\(/g) ?? []).length >= 2,
    'Missing paired tests');
}

function execute() {
  const id = Number(process.env.RUN_ID);
  requireState(positive(id) && fullSha(process.env.GITHUB_SHA), 'Unexpected review input');
  const run = read('actions/runs/' + id);
  requireState(run.id === id && run.path === '.github/workflows/check.yml' && run.event === 'pull_request' &&
    run.conclusion === 'success' && run.pull_requests.length === 1 && fullSha(run.head_sha), 'Unexpected run');
  const ref = run.pull_requests[0];
  requireState(positive(ref.number) && ref.base.sha === process.env.GITHUB_SHA &&
    ref.head.sha === run.head_sha, 'Different base or head');
  const path = 'pulls/' + ref.number;
  const pr = read(path);
  requireState(pr.base.sha === ref.base.sha && pr.head.sha === ref.head.sha, 'PR changed');
  const files = read(path + '/files?per_page=100');
  requireState(Array.isArray(files) && files.length === Math.min(pr.changed_files, 100), 'Incomplete PR files');
  const match = pair(pr.changed_files, files);
  if (inventoryOnly(files, pr.changed_files)) {
    reviewInventory(ref.base.sha, ref.head.sha);
  } else if (replayOnly(files, pr.changed_files)) {
    const proof = reviewReplay(ref.base.sha, ref.head.sha);
    requireState(proof.normal && proof.rollback && proof.counterexample, 'Incomplete replay coverage');
  } else if (match) {
    reviewPair(match, ref.head.sha);
  } else {
    console.log('Outside additive tools pilot. Separate review required.');
    return;
  }
  const latest = read(path);
  requireState(latest.base.sha === ref.base.sha && latest.head.sha === ref.head.sha, 'PR changed');
  console.log('Independent engineering review passed for ' + ref.head.sha);
}

export function reviewPair(match: NonNullable<ReturnType<typeof pair>>, head: string) {
  requireState(fullSha(head), 'Invalid revision');
  const tree = read('git/trees/' + head + '?recursive=1');
  requireState(tree.truncated === false, 'Incomplete file list');
  function content(path: string) {
    const entry = tree.tree.find((item: { path: string }) => item.path === path);
    requireState(entry?.type === 'blob' && entry.mode === '100644' && fullSha(entry.sha) &&
      positive(entry.size) && entry.size <= 32 * 1024, 'Unexpected file or mode');
    const blob = read('git/blobs/' + entry.sha);
    requireState(blob.sha === entry.sha && blob.encoding === 'base64', 'Missing file');
    return Buffer.from(blob.content, 'base64').toString('utf8');
  }
  inspectSources(match.name, content(match.tool), content(match.test));
}

if (import.meta.main) {
  try {
    execute();
  } catch {
    console.error('Engineering review incomplete. Verify the base, changed files, capabilities and test coverage.');
    process.exitCode = 1;
  }
}
