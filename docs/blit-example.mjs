// Run with node from the repository root. The live example requires an
// independently verified digest of api/v1/editions.json from that release.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const live = process.argv[2] === '--online';
const sha256 = (body) => createHash('sha256').update(body).digest('hex');
const pin = live ? process.argv[3] :
  JSON.parse(await readFile('.cache/release/files.json', 'utf8'))['api/v1/editions.json'];
assert.match(pin ?? '', /^[a-f0-9]{64}$/, 'Provide the trusted root digest');
async function checked(path, expected) {
  let body;
  if (live) {
    const res = await fetch('https://retrosoc.github.io/material/api/v1/' + path,
      { redirect: 'error', signal: AbortSignal.timeout(15000) });
    assert(res.ok, path + ' ' + res.status);
    body = Buffer.from(await res.arrayBuffer());
  } else body = await readFile('.cache/editorial/public/api/v1/' + path);
  assert.equal(sha256(body), expected.sha256, 'Digest mismatch. Refresh the release: ' + path);
  if (expected.bytes !== undefined) assert.equal(body.length, expected.bytes);
  return JSON.parse(body.toString('utf8'));
}
const root = await checked('editions.json', { sha256: pin });
const v = root.revision;
assert(Number.isSafeInteger(v) && v > 1 && root.schemaVersion === 1);
assert.deepEqual(root.available, [v]);
const prefix = 'editions/' + v + '/';
const manifest = await checked(prefix + 'manifest.json', root.manifest);
assert.equal(manifest.revision, v);
assert.equal(manifest.schemaVersion, 1);
const legacy = v <= 97 && !Object.hasOwn(root, 'format') && !Object.hasOwn(root, 'languages');
const triple = v >= 98 && v <= 105 && root.format === 'trilingual';
const languages = legacy ? ['zh', 'en'] : triple ? ['zh', 'zh-tw', 'en'] : ['zh', 'zh-tw', 'en', 'ja'];
for (const entry of [root, manifest]) {
  assert.equal(entry.format, legacy ? undefined : triple ? 'trilingual' : 'quadrilingual', 'Refresh the edition and reader');
  assert.deepEqual(entry.languages, legacy ? undefined : languages, 'Mixed language formats');
}
function localized(text) {
  assert.deepEqual(Object.keys(text).sort(), [...languages].sort(), 'Missing or unexpected translation');
  for (const lang of languages) assert(typeof text[lang] === 'string' && text[lang].trim(), lang);
}
const file = (path) => checked(path, manifest.files[path]);
const archive = await file(prefix + 'archive.json');
const delta = await file('changes/' + (v - 1) + '-' + v + '.json');
assert.equal(archive.revision, v);
assert.equal(delta.revision, v);
assert.equal(delta.from, v - 1);
const report = archive.news.find((row) => row.id === 'yosys-072-news');
assert(report, 'Report is no longer in this edition');
const event = archive.events.find((row) => report.events.includes(row.id) && row.id === 'yosys-072-release');
assert(event, 'Event unavailable');
const source = archive.sources.find((row) => row.id === report.source && event.sources.includes(row.id));
assert(source && source.verification === 'checked', 'Recheck the evidence');
for (const field of [report.title, event.summary, source.name]) localized(field);
const path = prefix + 'relations.json';
if (Object.hasOwn(manifest.files,path)) {
  const links = await file(path);
  assert.equal(links.schemaVersion, 1);
  assert.equal(links.revision, v);
  const selected = links.cases.filter(item =>
    ['yosys','openroad','risc-v'].every(target=>item.edges.some(e=>e.target===target)));
  const lead = selected.find(c=>c.eventId==='basilisk-release');
  assert(lead, 'Historical Blit lead unavailable in this edition');
  localized(lead.summary);
  const refs = new Set([...lead.sources, ...lead.edges.flatMap(e=>e.sources)]);
  const citations = links.sources.filter(s=>refs.has(s.id));
  assert.equal(citations.length,refs.size);
  for (const ref of citations)
    assert(archive.sources.some(s=>s.id===ref.id && s.url===ref.url && s.verification==='checked'));
  await checked('editions.json', {sha256:pin});
  for(const lang of languages) console.log(lang, lead.eventId, lead.version, lead.on,
    lead.summary[lang], citations.map(s=>s.url).join(' '));
}
await checked('editions.json', {sha256:pin});
console.log('v' + v, 'added', delta.added.length, 'modified', delta.modified.length, 'removed', delta.removed.length);
for (const lang of languages) console.log([
  lang + ' · ' + report.id + ' · ' + report.title[lang],
  event.id + ' · ' + event.on + ' · ' + event.summary[lang],
  source.id + ' · ' + source.name[lang] + ' · ' + source.author + ' · ' + source.published + ' · ' + source.url,
].join('\n'));
