import { history, replay } from './editorial/history';
import { coverage, evidenceIndex } from '../site/src/lib/evidence';

const log = history('.');
const sequence = Number(process.argv[2] ?? log.length);
if (!Number.isInteger(sequence) || sequence < 1 || sequence > log.length) throw Error('Unknown revision');
const edition = replay(log.slice(0, sequence));
const index = evidenceIndex(edition.data, sequence);
console.log(JSON.stringify({
  ...coverage(index),
  casesByVersion:index.cases.map(({event,version,edges}) => ({
    eventId:event.id, subject:event.entity, on:event.on, end:event.end, version,
    links:edges.map(({target,relation,citations})=>({
      target, relation, evidence:citations.map(({id,grade,published})=>({sourceId:id,grade,published})),
    })),
  })),
},null,2));
