import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseIssues, evidencePin, stats } from '../site/src/lib/insights';
import { history, replay } from './editorial/history';
import { read } from './editorial/batch';
import { renderDigest, selectEntries } from './intake/digest';
import { languages } from '../schemas/archive';

// Local reading copies only. A report is a candidate list, never a signed article.
const log = history('.');
const { data, last } = replay(log);
if (!last) throw Error('No published edition');
const directory = join('.cache', 'insights', 'v' + last.sequence);
mkdirSync(directory, { recursive: true });
for (const row of parseIssues(read('data/insights.yaml'))) {
  const pin = evidencePin(data, row);
  if (!pin) throw Error(row.id + ': evidence or period mismatch');
  const selection = selectEntries(log, last.sequence, row.period, row.until);
  const counts = stats(data, row);
  if (selection.counts.events !== counts.events || selection.counts.news !== counts.news)
    throw Error('Window count mismatch');
  const proof = [
    '# ' + row.title.zh + ' · ' + row.title.en,
    '',
    '待复核 / Draft · v' + last.sequence + ' · ' + row.until,
    'Evidence: ' + pin,
    'Events: ' + counts.events + ' · News: ' + counts.news,
    '',
    ...languages.flatMap(lang=>[row.title[lang],row.intro[lang],row.selection?.[lang]??'']),
  ];
  for (const part of row.sections) {
    proof.push(
      '',
      ...languages.flatMap(lang=>['## '+part.heading[lang],part.body[lang]]),
      '',
      [part.event, part.news, part.run].filter(Boolean).join(' · '),
    );
    for (const id of part.sources) proof.push('- ' + id + ' · ' + selection.sources.get(id)!.url);
  }
  const save = (suffix: string, body: string) => {
    const path = join(directory, row.id + suffix);
    if (existsSync(path) && readFileSync(path, 'utf8') !== body)
      throw Error('Preserve existing proof: ' + path);
    if (!existsSync(path)) writeFileSync(path, body, { flag: 'wx' });
  };
  save('.md', proof.join('\n') + '\n');
  for (const lang of languages) save('.' + lang + '.digest.md', renderDigest(selection, lang));
  console.log(row.id, pin === row.pin ? 'matched' : 'review required', pin, counts);
}
