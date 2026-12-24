import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inventory } from './changes';
import { localRepair, repairUsage } from './local-repair';
import { category, checkMembership, cohort, compareBatches, endpoint, goal, identifier, record, summarize } from './metrics';

const usage = `pnpm workflow plan [base [head]]  (omit head to include local edits)
pnpm workflow cohort <new-batch> <kind> <target> <hours> <max-retries-per-goal> <goal> [goal ...]
pnpm workflow start <batch> <goal> <maintenance|cross-module|core> <pr|merge>
pnpm workflow record <batch> <goal> <prompt|correction|manual-rerun|takeover|approval|manual-merge|retry|conflict|blocked|timeout|cancelled|reverted>
pnpm workflow record <batch> <goal> <pr|merge> <full-sha> <pr-number> <actions-run-id>
pnpm workflow report <batch>
pnpm workflow compare <earlier-batch> <later-batch>
${repairUsage}

Use opaque lower-case IDs. One owner records each goal locally under .cache.
Register original goals before start. Use their IDs for all subtasks. Missing
records remain unknown. A registered rate is provisional until the window closes.
Use one category and target per batch. Mixed batches have no combined rate.
Record pr after PR checks and merge after main checks. Reported results
are self-recorded observations, not proof of permission or CI success.`;

function run([command, ...args]: string[]): string | ReturnType<typeof localRepair> {
  if (!command || command === '--help') return usage;
  if (command === 'repair') return localRepair(args);
  if (command === 'compare' && args.length === 2) {
    const report = (batch: string): ReturnType<typeof summarize> => {
      const data = run(['report', batch]);
      if (typeof data !== 'string') throw new Error('Missing batch');
      return JSON.parse(data);
    };
    return JSON.stringify(compareBatches(report(args[0]), report(args[1])), null, 2);
  }
  if (command === 'plan' && args.length <= 2) return inventory(args[0], args[1]);
  const [batch, id, action, value] = args;
  const dir = join('.cache', 'workflow', 'batch-' + identifier.parse(batch));
  const manifest = join(dir, 'cohort.json');
  if (command === 'cohort' && args.length >= 6) {
    const plan = cohort.parse({ kind: id, target: action, hours: Number(value),
      maxRetries: Number(args[4]), goals: args.slice(5), opened: new Date().toISOString() });
    mkdirSync(join('.cache', 'workflow'), { recursive: true });
    mkdirSync(dir); // Never retrofit or overwrite an existing observation batch.
    writeFileSync(manifest, JSON.stringify(plan) + '\n', { flag: 'wx' });
    return 'Registered ' + plan.goals.length + ' original goals.';
  }
  const plan = existsSync(manifest) ? cohort.parse(JSON.parse(readFileSync(manifest, 'utf8'))) : undefined;
  const read = (file: string) => goal.parse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
  function readGoals() {
    return readdirSync(dir).filter(file => file.startsWith('goal-') && file.endsWith('.json')).sort().map(file => {
      const item = read(file);
      if (file !== 'goal-' + item.id + '.json') throw new Error('Mismatched goal ID.');
      return item;
    });
  }
  if (command === 'report' && args.length === 1) {
    return JSON.stringify(summarize(readGoals(), plan), null, 2);
  }
  const file = 'goal-' + identifier.parse(id) + '.json';
  if (command === 'start' && args.length === 4) {
    const item = goal.parse({ id, kind: category.parse(action), target: endpoint.parse(value),
      events: [], started: new Date().toISOString() });
    if (plan) checkMembership(plan, item, Date.now());
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, file), JSON.stringify(item) + '\n', { flag: 'wx' });
  } else if (command === 'record' && (args.length === 3 || args.length === 6)) {
    const item = read(file);
    if (item.id !== id) throw new Error('Mismatched goal ID.');
    record(item, action, ...args.slice(3));
    goal.parse(item);
    if (plan) {
      checkMembership(plan, item, Date.now());
      summarize(readGoals().map(row => row.id === item.id ? item : row), plan);
    }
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
