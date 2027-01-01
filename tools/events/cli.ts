import { existsSync } from 'node:fs';
import { pilotFile, pilotDraft, pilotProof } from './pilot';
import { reviewForm } from '../editorial/history';
import { readingCopy } from '../editorial/reading-copy';
import { loadArchive } from '../archive';
import { save } from '../editorial/translation';
import { auditPrograms, baseline, readPrograms } from './audit';
import { extract, reconcile } from './program';

const name = process.argv[2] ?? 'audit';
const programs = readPrograms();
const output = (file:string,value:unknown) => save('.cache/event-catalog/'+file+'.json', JSON.stringify(value,null,2)+'\n');
if (name==='audit') {
  const archive = loadArchive();
  const local = existsSync(pilotFile);
  console.log(local ? 'Including local pilot' : 'Archive only');
  const result = auditPrograms(local ? pilotDraft(archive).archive : archive, programs);
  output('coverage',result);
  console.table(result.map(({year,listed,nested,matched,todo,logistics})=>({
    year,listed,nested,logistics:logistics.length,details:matched.length,remaining:todo.length,
  })));
} else if (name==='proof') {
  if (!existsSync(pilotFile)) throw Error('No local review input at ' + pilotFile);
  const proof = pilotProof(loadArchive());
  auditPrograms(proof.data,programs);
  const file = '.cache/event-catalog/fsic-2025-program.md';
  save(file, readingCopy(proof,reviewForm(proof,0)));
  console.log('Unpublished review copy:',file);
} else if (name==='baseline') {
  const report = baseline('.cache/editorial/public');
  output('baseline',report);
  console.log('Local approved edition', report.revision, report.pages.length, 'pages',report.identity);
  console.table(report.searches.map(({results,...metrics})=>metrics));
} else if (name==='compare') {
  // Explicit network operation. Emit review candidates only, never rewrite data.
  for (const program of programs) {
    const response = await fetch(program.url,{redirect:'error',signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw Error(program.year+' HTTP '+response.status);
    const latest = extract(await response.text(),program.year);
    const diff = reconcile(program,latest.items);
    const revised = program.status!==latest.status || program.revision!==latest.revision;
    output('compare-'+program.year,{revision:latest.revision,status:latest.status,revised,...diff});
    console.log(program.year,latest.revision,diff.unchanged.length,'matched',diff.review.length,
      'unmatched incoming',diff.unmatched.length,'unmatched previous');
    if (revised || diff.review.length || diff.unmatched.length) process.exitCode=1;
  }
} else throw Error('Expected audit, baseline, proof or compare');
