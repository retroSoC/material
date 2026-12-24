import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inventory } from './changes';
import { localRepair, repairUsage } from './local-repair';
import { category, endpoint, goal, identifier, record, summarize } from './metrics';

const usage = `pnpm workflow plan [base [head]]  (omit head to include local edits)
pnpm workflow start <batch> <goal> <maintenance|cross-module|core> <pr|merge>
pnpm workflow record <batch> <goal> <prompt|correction|manual-rerun|takeover|approval|manual-merge|retry|conflict|blocked|timeout|cancelled|reverted>
pnpm workflow record <batch> <goal> <pr|merge> <full-sha> <pr-number> <actions-run-id>
pnpm workflow report <batch>
${repairUsage}

Use opaque lower-case IDs. One owner records each goal locally under .cache.
Use one category and target per batch. Mixed batches have no combined rate.
Record pr after PR checks and merge after main checks. Reported results
are self-recorded observations, not proof of permission or CI success.`;

function run([command, ...args]: string[]) {
  if (!command || command === '--help') return usage;
  if (command === 'repair') return localRepair(args);
  if (command === 'plan' && args.length <= 2) return inventory(args[0], args[1]);
  const [batch, id, action, value] = args;
  const dir = join('.cache', 'workflow', 'batch-' + identifier.parse(batch));
  const read = (file: string) => goal.parse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
  if (command === 'report' && args.length === 1) {
    const items = readdirSync(dir).filter(file => file.endsWith('.json')).sort().map(read);
    return JSON.stringify(summarize(items), null, 2);
  }
  const file = 'goal-' + identifier.parse(id) + '.json';
  if (command === 'start' && args.length === 4) {
    const item = { id, kind: category.parse(action), target: endpoint.parse(value),
      events: [], started: new Date().toISOString() };
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, file), JSON.stringify(item) + '\n', { flag: 'wx' });
  } else if (command === 'record' && (args.length === 3 || args.length === 6)) {
    const item = read(file);
    if (item.id !== id) throw new Error('Mismatched goal ID.');
    record(item, action, ...args.slice(3));
    writeFileSync(join(dir, file), JSON.stringify(item) + '\n');
  } else throw new Error(usage);
  return 'Updated local observation for ' + id;
}

try {
  console.log(await run(process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid workflow request');
  process.exitCode = 1;
}
