import {parseArgs} from 'node:util';
import {resumeTrace} from './trace';
import { batches, prepare } from '../editorial/batch';
import {acceptance} from './acceptance';
import { historicalEdition, reviewForm } from '../editorial/history';
import { readingCopy } from '../editorial/reading-copy';
import { loadArchive } from '../archive';
import { save } from '../editorial/translation';
import { auditPrograms, baseline, readPrograms } from './audit';
import { extract, reconcile } from './program';

const name = process.argv[2] ?? 'audit';
const programs = readPrograms();
const output = (file:string,value:unknown) => save('.cache/event-catalog/'+file+'.json', JSON.stringify(value,null,2)+'\n');
if (name==='acceptance') {
  const revision=121;
  const {data,wiki,last}=historicalEdition('.',revision);
  const report=acceptance(data,wiki);
  output('acceptance-'+revision,{revision,history:last!.id,...report});
  console.table(report.editions.map(({year,expected,entries,abstracts,withTechnical,recorded,objects,pending})=>
    ({year,expected,entries,abstracts,withTechnical,recorded,objects,pending})));
  console.log('Samples',report.samples.entries,'paths',report.paths.length,'pending nodes',report.trace.pending.length);
} else if (name==='audit') {
  const archive = loadArchive();
  const result = auditPrograms(archive, programs);
  output('coverage',result);
  console.table(result.map(({year,listed,nested,matched,todo,logistics,credits,links,objects,missing})=>({
    year,listed,nested,logistics:logistics.length,details:matched.length,remaining:todo.length,
    credits,links,objects,pending:missing.unresolved.length,recorded:matched.length-missing.video.length,
  })));
} else if (name==='trace') {
  const {values}=parseArgs({args:process.argv.slice(3),options:{
    root:{type:'string',multiple:true},depth:{type:'string'},limit:{type:'string'},
  }});
  const file='.cache/event-catalog/trace.json';
  const {report,expanded,reopened}=resumeTrace(loadArchive(),{
    roots:values.root,depth:values.depth===undefined?undefined:Number(values.depth),limit:Number(values.limit??Infinity),
  },file);
  console.log(file,{records:report.records.length,edges:report.edges.length,pending:report.pending.length,
    expanded:expanded.length,reopened:reopened.length,questions:report.records.filter(r=>r.questions.length).length});
} else if (name==='proof') {
  const proof = prepare('.',batches('.').find(row=>row.name==='fsic-2025-program')!);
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
} else throw Error('Expected acceptance, audit, trace, baseline, proof or compare');
