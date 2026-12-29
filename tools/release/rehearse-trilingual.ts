import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fixture } from '../../tests/editorial-fixture';
import { interfaceRevision, read } from '../editorial/batch';
import { json, write } from '../editorial/distribution';
import { history } from '../editorial/history';
import { materialize } from '../editorial/output';
import { candidates } from '../editorial/review';
import { fileMap, fingerprint } from './bundle';
import { fixtureRoot, verifyRelease, type FixtureBuild } from './verify';

// This command creates private fixture evidence only. The normal verifier
// still materializes from the real signed history and cannot select a fixture.
const { values } = parseArgs({ options: {
  reuse: { type: 'boolean' }, screenshots: { type: 'boolean' }, port: { type: 'string', default: '4399' },
} });
const port = Number(values.port);
assert(Number.isInteger(port) && port > 0 && port <= 65535 && port !== 4382, 'Choose an independent preview port');
process.env.SITE_BASE = '/material/';
process.env.SITE_ORIGIN = 'https://retrosoc.github.io';
process.env.ASTRO_TELEMETRY_DISABLED = '1';
const cache = resolve('.cache');
const evidence = join(cache, 'ja', 'rehearsal.json');
const startedAt = new Date().toISOString();

function protectedFiles() {
  const hash = createHash('sha256');
  for (const path of ['editorial/history', 'editorial/reviews', '.cache/editorial/public', '.cache/release']) {
    if (!existsSync(path)) continue;
    const files = readdirSync(path, { recursive: true, encoding: 'utf8', withFileTypes: true })
      .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort();
    for (const file of files) {
      hash.update(file).update(createHash('sha256').update(readFileSync(file)).digest());
    }
  }
  return hash.digest('hex');
}

const before = protectedFiles();
const previous = values.reuse ? JSON.parse(read(evidence)) : undefined;
const sample = values.reuse ? undefined : fixture({ withHistory: true });
const root = fixtureRoot(sample ? sample.root : previous.root);
const out = join(root, '.cache/editorial/public');
const report = join(root, '.cache/release/report.json');
let build: FixtureBuild | undefined;
const record = (fields: object) => write(evidence, json({
  fixtureOnly: true, root, out, report, startedAt, port, build, ...fields,
}));
console.log('ISOLATED_REHEARSAL', root);
try {
  if (sample) {
    record({ status: 'preparing' });
    mkdirSync(join(root, 'data/library'), { recursive: true });
    // Only the audit needs these inputs. The release renderer's allowlist
    // continues to exclude the entire intake and all review receipts.
    for (const path of ['editorial/backlog.yaml', 'data/library/manifest.json',
      'data/library/entries.jsonl', 'data/library/review.json', 'data/library/mapping.tsv']) {
      copyFileSync(path, join(root, path));
    }
    const old = sample.state();
    const names = sample.decideAll(old);
    const action = candidates(root, old, names, 'Private four-language rehearsal. Simulated decisions only.');
    console.log('SIMULATED_BATCHES', names.length, 'after revision', old.last?.sequence);
    const { revision, pages } = await materialize(root, action);
    build = { revision, pages, history: history(root).at(-1)!.id, artifact: fingerprint(fileMap(out)) };
  } else {
    assert(previous.fixtureOnly && previous.root === root && previous.out === out, 'Missing rehearsal context');
    assert(existsSync(join(out, 'manifest.json')), 'Create a new rehearsal first');
    build = previous.build ?? previous.publicCheck;
    assert(build && build.artifact === fingerprint(fileMap(out)), 'Retained files changed. Create a new rehearsal.');
  }
  const last = history(root).at(-1)!;
  assert(last.action.kind === 'publish' && last.action.batches.length > 0 &&
    last.action.batches.every(batch => batch.review.editor === 'Fixture editor'), 'Expected simulated reviews');
  const metadata = { revision: last.sequence, history: last.id, ui: interfaceRevision(root) };
  record({ ...metadata, status: 'verifying' });
  console.log('FIXTURE_OUTPUT', out);
  // The verifier checks exactly these files. A retry creates no new decisions,
  // release history, build or search index.
  const result = await verifyRelease(root, { port, screenshots: values.screenshots }, build);
  assert.equal(result.pending, 0, 'Every batch must be included in this rehearsal');
  assert.equal(result.publicCheck.history, last.id);
  assert.equal(protectedFiles(), before, 'The real history, receipts or published cache changed during rehearsal');
  record({ ...metadata, status: 'passed', completedAt: new Date().toISOString(), protectedFiles: before, ...result });
  console.log('FIXTURE_EVIDENCE', evidence);
} catch (error) {
  record({ status: 'failed', completedAt: new Date().toISOString(),
    protectedFilesUnchanged: protectedFiles() === before, error: String(error) });
  throw error;
}
