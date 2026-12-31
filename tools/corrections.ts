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
    const evidence = db.evidence(c.id, 'en');
    const claims = db.events.get(c.id)?.designLinks?.map(link=>({
      id: link.id, sources: evidence.filter(s=>link.sources.includes(s.id)).map(s=>s.url),
    }));
    db.check();
    const eventIds=db.data.news.find(n=>n.id===c.id)?.events;
    const status=triage(c, db.revision, evidence.map(s=>s.url), seen, claims,eventIds);
    console.log(JSON.stringify({ line, id: c.id, ...(c.design?{design:c.design}:{}), ...(c.reportEvent?{reportEvent:c.reportEvent}:{}), status }));
  } catch {
    console.log(JSON.stringify({ line, status: 'return-for-revision' }));
  }
}
