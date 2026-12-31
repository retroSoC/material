import { parseArgs } from 'node:util';
import { history } from '../editorial/history';
import { json, write } from '../editorial/distribution';
import { groupSchema } from './contract';
import { replayDataset } from './replay';
import { openDataset } from './reader';

const { positionals: [command, arg, id], values } = parseArgs({
  allowPositionals: true,
  options: { api: { type: 'string' }, revision: { type: 'string' } },
});
if (command === 'replay') {
  const start = performance.now();
  const { reports } = replayDataset(history(process.cwd()));
  const file = '.cache/dataset/replay.json';
  write(file, json(reports));
  console.log(file, reports.length, 'editions in', Math.round(performance.now() - start), 'ms');
} else {
  if (values.api && !values.revision) throw new Error('Supply a trusted --revision for offline data');
  const api = values.api ?? '.cache/editorial/public/api/v1';
  const reader = openDataset(api, values.api ? Number(values.revision) : history(process.cwd()).length);
  if (command === 'get') {
    const item = reader.get(groupSchema.parse(arg), id);
    const evidence = item.sourceIds.map((key) => reader.get('sources', key).record);
    console.log(json({ item, evidence }));
  } else if (command === 'events') {
    console.log(json(reader.events(arg === '-' ? undefined : arg, id)));
  } else if (command === 'designs') {
    const directory=reader.designs();
    if(!directory)throw Error('Design index unavailable');
    console.log(json(directory));
  } else if (command === 'projects') {
    const projects=reader.projectIndex();
    if(!projects)throw Error('Project index unavailable');
    console.log(json(projects));
  } else if (command === 'subjects') {
    const rows=reader.subjects();
    if (!rows) throw Error('Subject index unavailable');
    console.log(json(rows));
  } else if (command === 'kits') {
    console.log(json(reader.configurationIndex()));
  } else if (command === 'relations') {
    console.log(json(reader.relationshipIndex()));
  } else if (command === 'changes') {
    console.log(json(reader.changes()));
  } else {
    throw new Error('Use replay | get GROUP ID | events YEAR|- [REGION] | relations | designs | projects | subjects | kits | changes');
  }
  console.error(reader.reads.size, 'files,', [...reader.reads.values()].reduce((a, b) => a + b, 0), 'bytes');
}
