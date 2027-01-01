import { readFileSync } from 'node:fs';
import { profilesFor } from '../site/src/lib/profiles';
import { profileCopy } from './editorial/batch';
import { schemaText } from '../schemas/archive';
import { loadArchive, readWiki, reviewKey } from './archive';
import { auditPrograms, readPrograms } from './events/audit';

const data = loadArchive();
auditPrograms(data, readPrograms());
profilesFor(data, profileCopy('.'), true);
const articles = readWiki(data);
if (readFileSync('schemas/archive.schema.json', 'utf8').replaceAll('\r\n', '\n') !== schemaText()) {
  throw new Error('schemas/archive.schema.json is stale. Run pnpm schema and review the diff.');
}

console.log('Local preview ·', Object.entries(data).map(([k,v]) => k + ': ' + v.length).join(' · '));
console.log('Review revision:', reviewKey(data, articles));
console.log('Pending source checks:', data.sources.filter(s => s.verification === 'pending').map(s => s.id));
