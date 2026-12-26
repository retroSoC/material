import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { library } from './knowledge/library';
import { parseCorrection, triage } from '../site/src/lib/correction';

const load = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const site = '.cache/editorial/public/';
const db = library(site + 'api/v1', {
  revision: load(site + 'manifest.json').revision,
  sha256: load('.cache/release/files.json')['api/v1/editions.json'],
});
const seen = new Set<string>();
let line = 0;
for await (const value of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  line++;
  db.check();
  try {
    const c = parseCorrection(JSON.parse(value));
    const sources = db.evidence(c.id, 'en').map((s) => s.url);
    console.log(JSON.stringify({ line, id: c.id, status: triage(c, db.revision, sources, seen) }));
  } catch {
    console.log(JSON.stringify({ line, status: 'return-for-revision' }));
  }
}
